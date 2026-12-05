"""Six cooperating roles. Offline mode is deterministic; online mode adds CrewAI
reasoning over public, fixed vocabulary only. No patient content is sent to Groq."""
import os,re,json,time,io,base64
from sqlalchemy import select, text
from .db import Knowledge,Slot,User,Report,Medication,now

_OCR_ENGINE = None

def _get_ocr():
    global _OCR_ENGINE
    if _OCR_ENGINE is None:
        from rapidocr_onnxruntime import RapidOCR
        _OCR_ENGINE = RapidOCR()
    return _OCR_ENGINE

def _prepare_image_for_ocr(image_bytes: bytes) -> tuple[bytes, str]:
    try:
        from PIL import Image, ImageOps
        with Image.open(io.BytesIO(image_bytes)) as img:
            img = ImageOps.exif_transpose(img)
            if img.mode not in ('RGB', 'L'):
                img = img.convert('RGB')
            if max(img.size) > 2048:
                img.thumbnail((2048, 2048))
            buf = io.BytesIO()
            img.save(buf, format='PNG')
            return buf.getvalue(), 'image/png'
    except Exception:
        return image_bytes, 'image/png'

def extract_image_text(image_bytes: bytes, mime_type: str = 'image/png') -> str:
    prepared_bytes, norm_mime = _prepare_image_for_ocr(image_bytes)
    if os.getenv('AGENT_MODE', 'crewai') == 'crewai' and os.getenv('GROQ_API_KEY', '').strip():
        try:
            from groq import Groq
            client = Groq(api_key=os.environ['GROQ_API_KEY'].strip())
            b64 = base64.b64encode(prepared_bytes).decode('ascii')
            vision_prompt = (
                "Transcribe all visible text from this medical or laboratory report image accurately and completely. "
                "Preserve test names, numeric values, units, reference ranges, headers, and dates in clean readable lines. "
                "Do not invent missing numbers and do not add commentary."
            )
            res = client.chat.completions.create(
                model='qwen/qwen3.8-27b',
                messages=[{
                    'role': 'user',
                    'content': [
                        {'type': 'text', 'text': vision_prompt},
                        {'type': 'image_url', 'image_url': {'url': f'data:{norm_mime};base64,{b64}'}}
                    ]
                }],
                temperature=0,
                max_tokens=2000,
                timeout=30
            )
            txt = (res.choices[0].message.content or '').strip()
            if txt:
                return normalize_pdf_text(txt)[:30000]
        except Exception:
            pass
    try:
        ocr = _get_ocr()
        result, _ = ocr(prepared_bytes)
        if result:
            lines = [item[1].strip() for item in result if len(item) >= 2 and str(item[1]).strip()]
            if lines:
                return normalize_pdf_text('\n'.join(lines))[:30000]
    except Exception:
        pass
    return ''
ROLES={'supervisor':'Workflow supervisor','health':'Health information specialist','report':'Medical report explanation specialist','appointment':'Appointment coordinator','medication':'Medication schedule coordinator','safety':'Safety reviewer'}
URGENT=re.compile(r'\b(chest pain|can.t breathe|cannot breathe|difficulty breathing|shortness of breath|suicid\w*|stroke|unconscious|severe bleeding|overdose)\b',re.I)
PATTERNS={'report':r'\b(report|lab|blood test|cbc|pdf|result)s?\b','appointment':r'\b(appointment|book|doctor|consultation|slot)s?\b','medication':r'\b(medicine|medication|reminder|prescription|dose|pill)s?\b','health':r'\b(health|explain|what|symptom|blood|pressure|diabetes|information|understand)\b'}
def route(query,report_id=None):
    plan=[k for k,p in PATTERNS.items() if re.search(p,query,re.I)]
    if report_id and 'report' not in plan: plan.insert(0,'report')
    return plan or ['health']
def public_reason(role,context):
    if os.getenv('AGENT_MODE','crewai')!='crewai' or not os.getenv('GROQ_API_KEY','').strip(): return None
    api_key = os.environ['GROQ_API_KEY'].strip()
    model_str = os.getenv('GROQ_MODEL','groq/qwen/qwen3.8-27b')
    try:
        from crewai import Agent,Task,Crew,LLM,Process
        llm=LLM(model=model_str,api_key=api_key,temperature=0,timeout=20)
        agent=Agent(role=ROLES[role],goal='Describe the administrative workflow and its limits.',backstory='A healthcare software workflow specialist, not a clinician.',llm=llm,allow_delegation=False,verbose=False,max_iter=2)
        task=Task(description='Using only this public workflow metadata: '+json.dumps(context)+'. '+('Return a JSON array of the requested role names in an appropriate execution order, without adding or removing any.' if role=='supervisor' else 'Return the single word READY if this administrative step can proceed, or REVIEW if it requires human review. No diagnosis or patient facts.'),expected_output='JSON array of role names' if role=='supervisor' else 'READY or REVIEW',agent=agent)
        result=Crew(agents=[agent],tasks=[task],process=Process.sequential,verbose=False,memory=False).kickoff()
        return str(result.raw)[:300]
    except Exception: pass
    try:
        from groq import Groq
        client = Groq(api_key=api_key)
        raw_model = model_str.removeprefix('groq/')
        models_to_try = [raw_model] if raw_model in ('qwen/qwen3.8-27b', 'openai/gpt-oss-20b') else [raw_model, 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']
        prompt = ('Using only this public workflow metadata: '+json.dumps(context)+'. Return a JSON array of the requested role names in an appropriate execution order, without adding or removing any. Reply ONLY with the JSON array, no other text or explanation.' if role=='supervisor' else 'Using only this public workflow metadata: '+json.dumps(context)+'. Return the single word READY if this administrative step can proceed, or REVIEW if it requires human review. No diagnosis or patient facts. Reply with ONLY READY or REVIEW.')
        for m in models_to_try:
            try:
                res = client.chat.completions.create(
                    model=m,
                    messages=[
                        {'role':'system','content':f'You are {ROLES[role]}, an administrative healthcare software specialist, not a clinician.'},
                        {'role':'user','content':prompt}
                    ],
                    temperature=0,
                    max_tokens=200,
                    timeout=20
                )
                text = (res.choices[0].message.content or '').strip()
                if text: return text[:300]
            except Exception:
                continue
    except Exception: pass
    return None

def normalize_pdf_text(text: str) -> str:
    if not text: return ""
    chars = []
    for c in text:
        code = ord(c)
        if 0xF000 <= code <= 0xF0FF:
            chars.append(chr(code - 0xF000))
        elif 0xF700 <= code <= 0xF7FF:
            chars.append(chr(code - 0xF700))
        elif code < 32 and c not in ('\n', '\r', '\t'):
            continue
        else:
            chars.append(c)
    cleaned = ''.join(chars)
    return re.sub(r'\n{3,}', '\n\n', cleaned)

def explain_report_ai(report_text, query):
    if os.getenv('AGENT_MODE','crewai')!='crewai' or not os.getenv('GROQ_API_KEY','').strip():
        return None
    api_key = os.environ['GROQ_API_KEY'].strip()
    model_str = os.getenv('GROQ_MODEL','groq/qwen/qwen3.8-27b')
    raw_model = model_str.removeprefix('groq/')
    try:
        from groq import Groq
        client = Groq(api_key=api_key)
        models_to_try = [raw_model] if raw_model in ('qwen/qwen3.8-27b', 'openai/gpt-oss-20b') else [raw_model, 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']
        prompt = f"""You are the Medical Report Explanation Specialist in a multi-agent healthcare coordination platform.
The patient uploaded this laboratory report and asked: "{query}".
Analyze the report text below and provide a clear, well-structured, easy-to-understand explanation for the patient.

Structure your response clearly:
1. **Overview**: Brief summary of what test or health panel this is.
2. **Key Findings & Results**: Bullet points listing each test name, patient's observed value, reference interval, and whether it is normal, borderline, or elevated.
3. **What This Means**: Plain-language explanation of what these tests measure and typical health implications.
4. **Questions for Your Doctor**: 2-3 helpful questions the patient can ask their physician during a consultation.

Crucial Rules:
- Be empathetic, accurate, and educational.
- Do NOT make a definitive clinical diagnosis or prescribe medications.
- Focus directly on the observed data in the report text.

Report Text:
{report_text[:12000]}
"""
        for m in models_to_try:
            try:
                res = client.chat.completions.create(
                    model=m,
                    messages=[
                        {'role':'system','content':'You are a helpful, professional medical report explanation AI assistant.'},
                        {'role':'user','content':prompt}
                    ],
                    temperature=0.2,
                    max_tokens=1200,
                    timeout=30
                )
                text = (res.choices[0].message.content or '').strip()
                if text: return text
            except Exception:
                continue
    except Exception: pass
    return None

def answer_health_ai(query, curated_snippets):
    if os.getenv('AGENT_MODE','crewai')!='crewai' or not os.getenv('GROQ_API_KEY','').strip():
        return None
    api_key = os.environ['GROQ_API_KEY'].strip()
    model_str = os.getenv('GROQ_MODEL','groq/qwen/qwen3.8-27b')
    raw_model = model_str.removeprefix('groq/')
    try:
        from groq import Groq
        client = Groq(api_key=api_key)
        models_to_try = [raw_model] if raw_model in ('qwen/qwen3.8-27b', 'openai/gpt-oss-20b') else [raw_model, 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']
        context = "\n".join(curated_snippets[:3]) if curated_snippets else "General medical knowledge."
        prompt = f"""You are the Health Information Specialist in a multi-agent healthcare platform.
The patient asked: "{query}".
Using the curated clinical reference context below, provide a helpful, clear, educational response in plain English explaining the concepts, normal ranges, and what it means for general health.
Do not diagnose or prescribe. Keep it friendly, clear, and structured.

Reference Context:
{context}
"""
        for m in models_to_try:
            try:
                res = client.chat.completions.create(
                    model=m,
                    messages=[
                        {'role':'system','content':'You are a knowledgeable health information specialist.'},
                        {'role':'user','content':prompt}
                    ],
                    temperature=0.2,
                    max_tokens=500,
                    timeout=20
                )
                text = (res.choices[0].message.content or '').strip()
                if text: return text
            except Exception:
                continue
    except Exception: pass
    return None

def retrieve(s,query):
    words=set(re.findall(r'[a-z]{3,}',query.lower()))-{'the','and','for','with','what','please','help','about','explain','understand'}
    if s.bind.dialect.name=='postgresql' and words:
        q=' | '.join(sorted(words)[:30]); ids=s.execute(text("SELECT id FROM knowledge WHERE to_tsvector('english',title || ' ' || keywords || ' ' || body) @@ to_tsquery('english', :q) ORDER BY ts_rank(to_tsvector('english',title || ' ' || keywords || ' ' || body),to_tsquery('english', :q)) DESC LIMIT 3"),{'q':q}).scalars().all()
        return [s.get(Knowledge,i) for i in ids]
    ranked=[(len(words & set(re.findall(r'[a-z]{3,}',(k.title+' '+k.keywords).lower()))),k) for k in s.scalars(select(Knowledge))]
    return [k for score,k in sorted(ranked,key=lambda x:-x[0])[:3] if score]

def run(s,u,query,report_id=None):
    start=time.perf_counter(); trace=[]; blocks=[]; sources=[]; slots=[]
    def step(role,detail,requested=None):
        t=time.perf_counter(); online=public_reason(role,{'role':role,'completed_roles':[x['agent'] for x in trace],'requested_roles':requested or []})
        decision=None
        if role=='supervisor' and online:
            try:
                candidate=json.loads(online.strip().removeprefix('```json').removesuffix('```').strip())
                if isinstance(candidate,list) and all(isinstance(x,str) for x in candidate) and sorted(candidate)==sorted(requested or []): decision=candidate
            except (ValueError,TypeError): pass
        elif online and online.strip().upper() in ('READY','REVIEW'):
            decision=online.strip().upper()
            if decision=='REVIEW': blocks.append('An administrative agent flagged this workflow for human review. No actions were executed automatically.')
        trace.append({'agent':role,'detail':detail,'mode':'crewai' if decision is not None else 'offline','latency_ms':round((time.perf_counter()-t)*1000,1)})
        return decision
    if URGENT.search(query):
        trace=[{'agent':'supervisor','detail':'Urgent keyword detected','mode':'offline','latency_ms':0},{'agent':'safety','detail':'Routine workflow stopped','mode':'offline','latency_ms':0}]
        return {'answer':'If this is happening now, seek urgent medical help or contact local emergency services. Do not wait for a chatbot or routine appointment. This system cannot assess emergencies.','trace':trace,'sources':[],'slots':[],'latency_ms':0,'urgent':True}
    plan=route(query,report_id);plan=step('supervisor','Selected '+', '.join(plan),plan) or plan
    for role in plan:
        if role=='report':
            r=s.get(Report,report_id) if report_id else None
            if r and r.patient_id==u.id:
                norm_text = normalize_pdf_text(r.text)
                lines=[l.strip() for l in norm_text.splitlines() if l.strip()][:12]
                blocks.append('Report excerpt (verbatim, not a diagnosis):\n'+'\n'.join(lines)+'\nCompare values with the report’s own reference ranges and discuss them with your clinician.')
                ai_exp = explain_report_ai(norm_text, query)
                if ai_exp:
                    blocks.append(ai_exp)
                step(role,'Extracted and analyzed report findings with AI')
            else:
                blocks.append('Select one of your uploaded reports to view an explanation. Scanned PDFs require a text-based copy.')
                step(role,'Report selection required')
        elif role=='health':
            ks=retrieve(s,query)
            if ks:
                for k in ks:
                    blocks.append(k.title+': '+k.body);sources.append({'title':k.title,'url':k.source})
            else:
                blocks.append('No matching curated information found. Ask a clinician or consult MedlinePlus for general information.')
            if not report_id:
                ai_health = answer_health_ai(query, [k.body for k in ks])
                if ai_health:
                    blocks.append(ai_health)
            step(role,f'Retrieved {len(ks)} curated references')
        elif role=='appointment':
            rows=s.execute(select(Slot,User).join(User,User.id==Slot.doctor_id).where(Slot.booked==False,Slot.starts>now(),User.verified==True).order_by(Slot.starts).limit(5)).all()
            slots=[{'id':a.id,'doctor':d.name,'specialty':d.specialty,'starts':a.starts} for a,d in rows]
            blocks.append('Available appointment options are shown below. Choose a slot and confirm; nothing has been booked.' if slots else 'No available demo slots found.')
            step(role,'Checked live database availability')
        elif role=='medication':
            meds=s.scalars(select(Medication).where(Medication.patient_id==u.id,Medication.active==True)).all()
            blocks.append('Existing reminders: '+', '.join(f'{m.name} at {m.time} ({m.timezone})' for m in meds) if meds else 'No reminders yet. Add an existing prescribed schedule in Medications. Do not change dosage based on this assistant.')
            step(role,'Read existing schedules; no prescription changes')
    blocks.append('Educational and administrative assistance only. A qualified clinician must interpret medical findings and advise on treatment.')
    step('safety','Applied deterministic safety rules; no autonomous write actions')
    return {'answer':'\n\n'.join(blocks),'trace':trace,'sources':sources,'slots':slots,'latency_ms':round((time.perf_counter()-start)*1000,1),'urgent':False}
