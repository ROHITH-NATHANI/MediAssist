import React, { useState, useEffect, useCallback, FormEvent, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  HeartPulse,
  LayoutDashboard,
  MessageSquare,
  CalendarDays,
  FileText,
  Pill,
  LogOut,
  ShieldCheck,
  Stethoscope,
  ArrowUpRight,
  Menu,
  X,
  Send,
  Clock,
  CheckCircle2,
  Plus,
  Upload,
  Download,
  Trash2,
  BookOpen,
  Search,
  Sparkles,
  Cpu,
  Check,
  AlertCircle
} from 'lucide-react';
import './style.css';

type User = { id: number; name: string; email: string; role: string; specialty: string; verified: boolean };
type Slot = { id: number; doctor: string; specialty: string; starts: string };
type Appointment = Slot & { patient: string; status: string; notes: string; slot_id: number };
type Doctor = { id: number; name: string; specialty: string; verified?: boolean };
type Report = { id: number; name: string; created: string; preview: string };
type Med = { id: number; name: string; instructions: string; time: string; timezone: string; taken: boolean; due: boolean };
type ChatResult = {
  answer: string;
  trace: { agent: string; detail: string; mode: string; latency_ms: number }[];
  sources: { title: string; url: string }[];
  slots: Slot[];
  latency_ms: number;
  urgent: boolean;
};
type Stats = { patients: number; doctors: number; appointments: number; agent_runs: number; doctor_accounts: Doctor[] };

type DiseaseInfo = {
  id: string;
  name: string;
  category: string;
  overview: string;
  symptoms: string[];
  biomarkers: string[];
  diet: string;
  lifestyle: string;
  medicalCare: string;
  doctorSpecialty: string;
};

const DISEASES_DATABASE: DiseaseInfo[] = [
  {
    id: 'cad',
    name: 'Coronary Artery Disease & Atherosclerosis',
    category: 'Cardiology',
    overview: 'Narrowing or blockage of the coronary arteries usually caused by the buildup of fatty plaques (atheroma), reducing blood and oxygen supply to the heart muscle.',
    symptoms: ['Chest tightness or pressure (angina)', 'Shortness of breath with exertion', 'Fatigue', 'Radiating pain to left arm or jaw'],
    biomarkers: ['Apolipoprotein B (Apo B)', 'Cardio hsCRP', 'Lipid Profile (LDL, HDL, Triglycerides)', 'High-Sensitivity Troponin-I'],
    diet: 'Mediterranean or DASH dietary pattern: rich in vegetables, legumes, whole grains, nuts, and omega-3 fatty acids. Strictly limit saturated fats, trans fats, and excess dietary sodium.',
    lifestyle: 'Aim for 150+ minutes of moderate aerobic activity weekly. Stop smoking completely, manage psychological stress through mindfulness, and ensure 7-8 hours of restorative sleep.',
    medicalCare: 'Physician-prescribed lipid-lowering therapy (statins, ezetimibe), antiplatelet therapy (aspirin), blood pressure monitoring, and periodic cardiac stress testing.',
    doctorSpecialty: 'Cardiology'
  },
  {
    id: 'diabetes',
    name: 'Type 2 Diabetes Mellitus',
    category: 'Endocrinology',
    overview: 'A metabolic disorder characterized by high blood glucose levels resulting from insulin resistance combined with progressive beta-cell dysfunction.',
    symptoms: ['Increased thirst (polydipsia)', 'Frequent nighttime urination', 'Unexplained fatigue', 'Blurred vision', 'Slow-healing skin cuts'],
    biomarkers: ['HbA1c (Glycated Hemoglobin)', 'Fasting Plasma Glucose', 'Post-Prandial Blood Sugar', 'Urine Microalbumin/Creatinine Ratio'],
    diet: 'Low-glycemic-index meals with complex carbohydrates, high dietary fiber (30g+/day), lean proteins, and healthy monounsaturated fats. Eliminate refined sugars and sweetened drinks.',
    lifestyle: 'Post-meal walking (10-15 minutes), progressive resistance exercises 2-3 times per week to enhance muscle insulin sensitivity, and daily foot checks.',
    medicalCare: 'Regular HbA1c testing every 3-6 months (target < 7% for most adults), adherence to prescribed oral hypoglycemics (metformin, SGLT2i, GLP-1 RA) or insulin, annual retinal exam.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'hypertension',
    name: 'Essential Hypertension (High Blood Pressure)',
    category: 'Cardiology',
    overview: 'Persistent elevation of systemic arterial blood pressure (>= 130/80 mmHg), placing chronic mechanical strain on the heart, cerebral arteries, and renal vasculature.',
    symptoms: ['Frequently asymptomatic ("silent killer")', 'Occasional morning occipital headache', 'Lightheadedness', 'Mild chest discomfort'],
    biomarkers: ['Systolic & Diastolic BP Readings', 'Serum Creatinine & eGFR', 'Serum Electrolytes (Sodium, Potassium)', 'Lipid Profile'],
    diet: 'Strict DASH diet: sodium intake below 2,000 mg/day (ideally < 1,500 mg), abundance of potassium-rich foods (bananas, spinach, sweet potatoes), and minimal alcohol intake.',
    lifestyle: 'Regular daily cardiovascular exercise (brisk walking, cycling, swimming), weight loss if BMI > 25, structured breathing exercises, and avoiding stimulants.',
    medicalCare: 'Home blood pressure monitoring morning and evening; clinician-guided antihypertensive medication (ACE inhibitors, ARBs, CCBs, thiazide diuretics) taken consistently.',
    doctorSpecialty: 'Cardiology'
  },
  {
    id: 'hypothyroid',
    name: 'Hypothyroidism (Underactive Thyroid)',
    category: 'Endocrinology',
    overview: 'Inadequate production of thyroid hormones (T3 and T4) by the thyroid gland, leading to a generalized deceleration of basal metabolic rate and cellular functions.',
    symptoms: ['Persistent sluggishness & chronic fatigue', 'Unexplained weight gain', 'Extreme cold intolerance', 'Dry brittle hair and skin', 'Constipation', 'Depressive mood'],
    biomarkers: ['TSH (Thyroid Stimulating Hormone)', 'Free T4 (Thyroxine)', 'Free T3', 'Anti-TPO Antibodies (Hashimoto screening)'],
    diet: 'Nutrient-dense whole-food diet containing sufficient dietary selenium (Brazil nuts, eggs), zinc, and adequate iodine. Avoid excessive raw goitrogens (uncooked kale/soy) around medication times.',
    lifestyle: 'Gentle, consistent movement routines, keeping the body warm, stress moderation, and structured circadian sleep schedules to manage fatigue.',
    medicalCare: 'Daily synthetic thyroid hormone replacement (Levothyroxine) taken strictly on an empty stomach with plain water, 30-60 minutes before breakfast; TSH monitoring every 6-12 weeks.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'anemia',
    name: 'Iron Deficiency Anemia',
    category: 'Hematology',
    overview: 'Depletion of total body iron stores leading to impaired hemoglobin synthesis, reduced oxygen-carrying capacity of circulating red blood cells, and tissue hypoxia.',
    symptoms: ['Pallor (pale skin, conjunctiva, gums)', 'Weakness and shortness of breath upon climbing stairs', 'Cold extremities', 'Brittle spoon-shaped nails', 'Headaches'],
    biomarkers: ['Complete Blood Count (CBC - Hb, RBC, MCV, MCH)', 'Serum Ferritin', 'Total Iron Binding Capacity (TIBC)', 'Transferrin Saturation'],
    diet: 'Incorporate heme-iron sources (lean poultry, fish) or non-heme iron (lentils, chickpeas, fortified grains, spinach) paired with Vitamin C (citrus, bell peppers) to maximize absorption. Avoid tea/coffee with meals.',
    lifestyle: 'Pace daily physical tasks to avoid sudden exhaustion, allow extra recovery time, and identify any underlying occult blood loss (gastrointestinal or heavy menstrual cycles).',
    medicalCare: 'Oral elemental iron supplementation (ferrous sulfate/fumarate/bisglycinate) taken as prescribed, often on alternate days to reduce GI side effects; follow-up CBC in 8-12 weeks.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'nafld',
    name: 'Metabolic Dysfunction-Associated Steatotic Liver (MASLD / NAFLD)',
    category: 'Gastroenterology',
    overview: 'Pathological buildup of triglyceride droplets within hepatocytes (steatosis) in individuals without significant alcohol consumption, tightly linked to obesity and metabolic syndrome.',
    symptoms: ['Often asymptomatic', 'Vague upper right quadrant abdominal fullness or ache', 'Fatigue', 'Insulin resistance signs'],
    biomarkers: ['Liver Function Tests (SGPT/ALT, SGOT/AST, GGT)', 'Lipid Profile', 'Fasting Blood Sugar', 'Abdominal Ultrasound / FibroScan'],
    diet: 'Eliminate high-fructose corn syrup, commercial sodas, sweetened juices, and ultra-processed baked goods. Emphasize extra-virgin olive oil, cruciferous vegetables, green tea, and high fiber.',
    lifestyle: 'Targeting a 7-10% gradual reduction in body weight has been clinically proven to reverse hepatic steatosis and reduce liver inflammation. Minimum 30 mins brisk walking daily.',
    medicalCare: 'Routine hepatology evaluation, liver enzyme surveillance every 6 months, cardiovascular risk optimization, and avoidance of hepatotoxic substances or unverified herbal supplements.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'asthma',
    name: 'Bronchial Asthma',
    category: 'Pulmonology',
    overview: 'A chronic inflammatory disease of the respiratory airways characterized by bronchial hyperresponsiveness, airway edema, mucus hypersecretion, and variable airflow obstruction.',
    symptoms: ['Recurrent wheezing', 'Shortness of breath especially during exercise or nighttime', 'Chest tightness', 'Persistent dry or spasmodic cough'],
    biomarkers: ['Spirometry (FEV1 / FVC ratio, Bronchodilator reversibility)', 'Peak Expiratory Flow (PEF)', 'Absolute Eosinophil Count', 'Serum IgE levels'],
    diet: 'Anti-inflammatory diet rich in antioxidants (Vitamin C, E, beta-carotene), magnesium-rich nuts, and fresh produce. Be mindful of food preservatives like sulfites if asthma is sensitive.',
    lifestyle: 'Identify and eliminate environmental triggers: dust mites (hypoallergenic mattress covers), mold, pet dander, tobacco smoke, and sudden cold air exposure (wear a scarf over mouth/nose).',
    medicalCare: 'Dual inhaler management: daily maintenance controller (inhaled corticosteroid / LABA) and quick-relief rescue inhaler (albuterol/salbutamol). Master proper spacer technique and maintain an Asthma Action Plan.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'ckd',
    name: 'Chronic Kidney Disease (CKD)',
    category: 'Nephrology',
    overview: 'Gradual, progressive loss of renal parenchymal filtration capacity lasting over 3 months, commonly arising as a secondary complication of poorly controlled diabetes or chronic hypertension.',
    symptoms: ['Peripheral swelling in ankles, feet, or eyelids (edema)', 'Changes in urinary volume or foamy urine', 'Persistent fatigue', 'Loss of appetite and metallic taste', 'Muscle twitches'],
    biomarkers: ['eGFR (estimated Glomerular Filtration Rate)', 'Serum Creatinine', 'Blood Urea Nitrogen (BUN)', 'Urine Albumin-to-Creatinine Ratio (uACR)', 'Serum Potassium & Phosphorus'],
    diet: 'Kidney-friendly dietary guidelines guided by a renal dietitian: controlled high-biological-value protein intake, strict sodium restriction, and personalized potassium and phosphorus adjustments based on lab stages.',
    lifestyle: 'Strict blood pressure targets (typically < 120-130 mmHg systolic), maintaining optimal hydration without fluid overload, smoking cessation, and gentle low-impact walking.',
    medicalCare: 'Strict avoidance of nephrotoxic medications (especially over-the-counter NSAIDs like ibuprofen/naproxen); renal protective medications (ACEi/ARBs, SGLT2 inhibitors) under nephrologist guidance.',
    doctorSpecialty: 'General Medicine'
  }
];

const base = import.meta.env.VITE_API_URL || '/api';
let auth = sessionStorage.getItem('mediassist_token') || '';

async function api<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const headers = new Headers(opts.headers);
  if (auth) headers.set('Authorization', 'Bearer ' + auth);
  if (opts.body && !(opts.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const r = await fetch(base + path, { ...opts, headers });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw Error(typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail || 'Request failed'));
  }
  return r.json();
}

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
const patch = (body: unknown): RequestInit => ({ method: 'PATCH', body: JSON.stringify(body) });
const date = (s: string) => new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const nav = [
  ['Overview', LayoutDashboard],
  ['Assistant', MessageSquare],
  ['Diseases & Care', BookOpen],
  ['Appointments', CalendarDays],
  ['Medical reports', FileText],
  ['Medications', Pill]
] as const;

// Helper to render formatted text with zero literal asterisks
function renderCleanInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  // Match bold **text** or italic *text*
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index).replace(/[*#_`]/g, ''));
    }
    if (match[2]) {
      parts.push(<strong key={match.index} className="font-semibold text-teal-950">{match[2]}</strong>);
    } else if (match[3]) {
      parts.push(<em key={match.index} className="text-slate-600 font-medium">{match[3]}</em>);
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex).replace(/[*#_`]/g, ''));
  }
  return parts.length > 0 ? parts : text.replace(/[*#_`]/g, '');
}

function FormattedAnswer({ text }: { text: string }) {
  if (!text) return null;
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let inExcerpt = false;
  let excerptLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      if (inExcerpt && excerptLines.length) {
        elements.push(
          <div key={`excerpt-${i}`} className="bg-slate-50 border border-slate-200 rounded-lg p-3 my-2 text-xs font-mono text-slate-700 whitespace-pre-wrap">
            <div className="font-semibold text-slate-800 text-xs mb-1 uppercase tracking-wider flex items-center gap-1.5">
              <FileText size={14} className="text-teal-700" /> Lab Report Excerpt (Verbatim)
            </div>
            {excerptLines.join('\n')}
          </div>
        );
        excerptLines = [];
        inExcerpt = false;
      }
      continue;
    }

    if (trimmed.startsWith('Report excerpt (verbatim')) {
      inExcerpt = true;
      continue;
    }

    if (inExcerpt) {
      if (
        trimmed.startsWith('Compare values with') ||
        trimmed.startsWith('###') ||
        trimmed.startsWith('**') ||
        trimmed.startsWith('Hello') ||
        trimmed.startsWith('Important Note')
      ) {
        inExcerpt = false;
        if (excerptLines.length) {
          elements.push(
            <div key={`excerpt-${i}`} className="bg-slate-50 border border-slate-200 rounded-lg p-3 my-2 text-xs font-mono text-slate-700 whitespace-pre-wrap">
              <div className="font-semibold text-slate-800 text-xs mb-1 uppercase tracking-wider flex items-center gap-1.5">
                <FileText size={14} className="text-teal-700" /> Lab Report Excerpt (Verbatim)
              </div>
              {excerptLines.join('\n')}
            </div>
          );
          excerptLines = [];
        }
      } else {
        excerptLines.push(trimmed);
        continue;
      }
    }

    // Safety disclaimer callout
    if (trimmed.startsWith('Educational and administrative assistance only') || trimmed.startsWith('Important Note:')) {
      const isImportant = trimmed.startsWith('Important Note:');
      elements.push(
        <div key={i} className={`rounded-lg p-3 my-3 text-xs flex items-start gap-2.5 ${isImportant ? 'bg-sky-50 border border-sky-200 text-sky-900' : 'bg-amber-50 border border-amber-200 text-amber-900'}`}>
          {isImportant ? <AlertCircle size={16} className="text-sky-700 mt-0.5 shrink-0" /> : <ShieldCheck size={16} className="text-amber-700 mt-0.5 shrink-0" />}
          <span className="leading-relaxed">{renderCleanInline(trimmed)}</span>
        </div>
      );
      continue;
    }

    // Markdown headers ### Title or ## Title
    if (/^#{1,4}\s+/.test(trimmed)) {
      const title = trimmed.replace(/^#{1,4}\s+/, '').replace(/[*_#]/g, '');
      elements.push(
        <div key={i} className="mt-4 mb-2 pb-1 border-b border-teal-100 flex items-center gap-1.5 text-teal-900 font-bold text-sm">
          <Sparkles size={14} className="text-teal-600" />
          <span>{title}</span>
        </div>
      );
      continue;
    }

    // Bullet points (single or nested)
    if (/^(\s*[*•\-]\s+)/.test(raw)) {
      const cleanContent = raw.replace(/^(\s*[*•\-]\s+)/, '');
      const isSubBullet = /^\s{2,}/.test(raw);
      elements.push(
        <div key={i} className={`flex items-start gap-2 my-1.5 ${isSubBullet ? 'ml-5 text-xs text-slate-700' : 'ml-1 text-sm text-slate-800'}`}>
          <span className={`rounded-full shrink-0 mt-2 ${isSubBullet ? 'w-1 h-1 bg-teal-400' : 'w-1.5 h-1.5 bg-teal-700'}`} />
          <div className="leading-relaxed flex-1">{renderCleanInline(cleanContent)}</div>
        </div>
      );
      continue;
    }

    // Regular line
    elements.push(
      <p key={i} className="my-1.5 leading-relaxed text-sm text-slate-800">
        {renderCleanInline(trimmed)}
      </p>
    );
  }

  if (inExcerpt && excerptLines.length) {
    elements.push(
      <div key="excerpt-end" className="bg-slate-50 border border-slate-200 rounded-lg p-3 my-2 text-xs font-mono text-slate-700 whitespace-pre-wrap">
        <div className="font-semibold text-slate-800 text-xs mb-1 uppercase tracking-wider flex items-center gap-1.5">
          <FileText size={14} className="text-teal-700" /> Lab Report Excerpt (Verbatim)
        </div>
        {excerptLines.join('\n')}
      </div>
    );
  }

  return <div className="formatted-answer">{elements}</div>;
}

// Live Multi-Agent Swarm Visualizer Animation
function AgentWorkflowAnimation({ busy }: { busy: boolean }) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (!busy) return;
    const interval = setInterval(() => {
      setActiveStep((s) => (s + 1) % 4);
    }, 1100);
    return () => clearInterval(interval);
  }, [busy]);

  const stages = [
    { role: 'Supervisor', name: 'Workflow Supervisor', desc: 'Evaluating clinical intent & routing specialists', icon: Cpu },
    { role: 'Report Specialist', name: 'Medical Report Specialist', desc: 'Parsing multi-page PDF & extracting biomarkers', icon: Sparkles },
    { role: 'Health Specialist', name: 'Health Info Specialist', desc: 'Cross-checking curated clinical knowledge', icon: HeartPulse },
    { role: 'Safety Guard', name: 'Safety Reviewer', desc: 'Validating zero clinical prescription policies', icon: ShieldCheck }
  ];

  if (!busy) return null;

  return (
    <div className="agent-pipeline-box animate-fadeIn">
      <div className="flex items-center justify-between pb-2 border-b border-teal-700/50">
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <strong className="text-xs uppercase tracking-wider text-emerald-300 font-bold">
            Multi-Agent Reasoning Swarm Active
          </strong>
        </div>
        <span className="text-xs bg-teal-800/90 text-teal-200 px-2.5 py-0.5 rounded-full border border-teal-600/40 flex items-center gap-1">
          <Cpu size={12} className="animate-spin" /> Groq AI Reasoning
        </span>
      </div>

      <div className="agent-grid">
        {stages.map((stage, idx) => {
          const isCurrent = activeStep === idx;
          const isDone = activeStep > idx;
          return (
            <div key={stage.role} className={`agent-card ${isCurrent ? 'active' : ''}`}>
              <div className="flex items-center gap-1.5 mb-1">
                <div className={`agent-badge-num ${isCurrent ? 'bg-emerald-400 text-teal-950 animate-bounce' : isDone ? 'bg-teal-600 text-white' : 'bg-teal-900 text-teal-300'}`}>
                  {isDone ? '✓' : idx + 1}
                </div>
                <span className="font-semibold text-xs truncate text-white">{stage.role}</span>
              </div>
              <p className="text-[11px] leading-tight text-teal-100/80">{stage.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-teal-200/80 pt-2 border-t border-teal-800/40">
        <span className="flex items-center gap-1.5">
          <Activity size={13} className="text-emerald-400 animate-pulse" />
          <span>Active Phase: <strong>{stages[activeStep].name}</strong></span>
        </span>
        <span className="italic">Sequential Multi-Agent Verification</span>
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState('Overview');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(!!auth);
  const [mobile, setMobile] = useState(false);
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState('patient@demo.test');
  const [password, setPassword] = useState('DemoPass123!');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [meds, setMeds] = useState<Med[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [doctorFilter, setDoctorFilter] = useState('');
  const [message, setMessage] = useState('');
  const [reportId, setReportId] = useState('');
  const [history, setHistory] = useState<{ question: string; result: ChatResult }[]>([]);
  const [pendingSlot, setPendingSlot] = useState<Slot | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});

  // Disease Library state
  const [diseaseSearch, setDiseaseSearch] = useState('');
  const [diseaseCategory, setDiseaseCategory] = useState('All');

  const refresh = useCallback(async () => {
    if (!user) return;
    if (user.role === 'patient') {
      const [a, d, r, m] = await Promise.all([
        api<Appointment[]>('/appointments'),
        api<Doctor[]>('/doctors'),
        api<Report[]>('/reports'),
        api<Med[]>('/medications')
      ]);
      setAppointments(a);
      setDoctors(d);
      setReports(r);
      setMeds(m);
    } else if (user.role === 'doctor' && user.verified) {
      setAppointments(await api<Appointment[]>('/appointments'));
    } else if (user.role === 'admin') {
      setStats(await api<Stats>('/admin/stats'));
    }
  }, [user]);

  useEffect(() => {
    if (auth)
      api<User>('/me')
        .then(setUser)
        .catch(() => {
          auth = '';
          sessionStorage.removeItem('mediassist_token');
        })
        .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh().catch((e) => setError(e.message));
    if (user?.role === 'patient') {
      const id = setInterval(() => api<Med[]>('/medications').then(setMeds).catch(() => {}), 30000);
      return () => clearInterval(id);
    }
  }, [refresh, user]);

  useEffect(() => {
    if (user?.role === 'patient' && page === 'Appointments')
      api<Slot[]>('/slots' + (doctorFilter ? '?doctor_id=' + doctorFilter : ''))
        .then(setSlots)
        .catch((e) => setError(e.message));
  }, [page, doctorFilter, user]);

  async function action(fn: () => Promise<void>, success = 'Saved successfully') {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await fn();
      await refresh();
      setNotice(success);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function login(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api<{ token: string; user: User }>(
        '/auth/' + (register ? 'register' : 'login'),
        post({ email, password, ...(register ? { name } : {}) })
      );
      auth = r.token;
      sessionStorage.setItem('mediassist_token', auth);
      setUser(r.user);
      setPage('Overview');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    auth = '';
    sessionStorage.removeItem('mediassist_token');
    setUser(null);
    setHistory([]);
    setAppointments([]);
    setReports([]);
    setMeds([]);
    setSlots([]);
    setStats(null);
    setNotice('');
    setError('');
    setPendingSlot(null);
    setReportId('');
    setMessage('');
    setNotes({});
    setPage('Overview');
  }

  // Filtered diseases
  const filteredDiseases = useMemo(() => {
    return DISEASES_DATABASE.filter((d) => {
      const matchCategory = diseaseCategory === 'All' || d.category === diseaseCategory;
      const q = diseaseSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.overview.toLowerCase().includes(q) ||
        d.symptoms.some((s) => s.toLowerCase().includes(q)) ||
        d.biomarkers.some((b) => b.toLowerCase().includes(q));
      return matchCategory && matchSearch;
    });
  }, [diseaseSearch, diseaseCategory]);

  if (loading) return <div className="loading">Loading MediAssist…</div>;

  if (!user)
    return (
      <main className="auth">
        <section className="auth-hero">
          <div className="brand">
            <HeartPulse /> MediAssist
          </div>
          <span className="eyebrow">CONNECTED CARE · MULTI-AGENT PLATFORM</span>
          <h1>Healthcare coordination, made simpler.</h1>
          <p>One unified workspace for intelligent lab report analysis, appointment booking, medication schedules, and disease care guides.</p>
          <div className="hero-tags">
            <span>
              <ShieldCheck /> Privacy-first design
            </span>
            <span>
              <Activity /> Six Groq AI agents
            </span>
            <span>
              <BookOpen /> Disease Care Library
            </span>
          </div>
          <small>Educational prototype · Not a medical service</small>
        </section>
        <section className="auth-form">
          <form onSubmit={login}>
            <div className="eyebrow">PATIENT & CLINIC PORTAL</div>
            <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
            <p>Sign in to your healthcare workspace.</p>
            {error && <div role="alert" className="error">{error}</div>}
            {register && (
              <label>
                Full name
                <input required value={name} onChange={(e) => setName(e.target.value)} />
              </label>
            )}
            <label>
              Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Password
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            </button>
            <button
              type="button"
              className="link"
              onClick={() => {
                setRegister(!register);
                setEmail('');
                setPassword('');
              }}
            >
              {register ? 'Already registered? Sign in' : 'New patient? Create account'}
            </button>
            <div className="demo">
              <strong>Explore the synthetic demo</strong>
              {[
                ['Patient', 'patient'],
                ['Doctor', 'doctor1'],
                ['Admin', 'admin']
              ].map(([label, account]) => (
                <button
                  type="button"
                  key={account}
                  onClick={() => {
                    setRegister(false);
                    setEmail(account + '@demo.test');
                    setPassword('DemoPass123!');
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </form>
        </section>
      </main>
    );

  const due = meds.filter((m) => m.due).length;
  const upcoming = appointments.filter((a) => a.status === 'booked').length;
  const menu = user.role === 'patient' ? nav : user.role === 'doctor' ? [nav[0], nav[3]] : [nav[0]];

  function go(p: string) {
    setPage(p);
    setMobile(false);
    setError('');
    setNotice('');
  }

  const bookSlot = (s: Slot) => (
    <div className="slot" key={s.id}>
      <div>
        <strong>{s.doctor}</strong>
        <small>{s.specialty} · {date(s.starts)}</small>
      </div>
      <button className="outline" disabled={busy} onClick={() => setPendingSlot(s)}>
        Select
      </button>
    </div>
  );

  return (
    <div className="shell">
      <aside className={mobile ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <HeartPulse /> MediAssist{' '}
          <button className="mobile-close" onClick={() => setMobile(false)} aria-label="Close menu">
            <X />
          </button>
        </div>
        <div className="workspace">
          <div className="avatar">{user.name[0]}</div>
          <div>
            <strong>{user.name}</strong>
            <small>{user.role} workspace</small>
          </div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        {menu.map(([p, I]) => (
          <button key={p} className={'nav ' + (page === p ? 'active' : '')} onClick={() => go(p)}>
            <I size={19} />
            {p}
          </button>
        ))}
        <div className="side-bottom">
          <div className="small-note">
            <ShieldCheck size={17} /> Synthetic data only
          </div>
          <button className="nav" onClick={logout}>
            <LogOut size={19} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header>
          <button className="mobile-toggle" aria-label="Open menu" onClick={() => setMobile(true)}>
            <Menu />
          </button>
          <div>
            <span className="eyebrow">HEALTHCARE WORKSPACE</span>
            <h1>{page}</h1>
          </div>
          <span className="status">
            <span /> {user.role} portal
          </span>
        </header>

        {error && (
          <div className="error" role="alert">
            {error}
            <button aria-label="Dismiss" onClick={() => setError('')}>
              ×
            </button>
          </div>
        )}
        {notice && (
          <div className="success" role="status">
            {notice}
            <button onClick={() => setNotice('')}>×</button>
          </div>
        )}

        {/* OVERVIEW PAGE */}
        {page === 'Overview' && (
          <>
            <section className="welcome">
              <div>
                <span className="eyebrow">YOUR CARE, CONNECTED</span>
                <h2>Welcome, {user.name.split(' ')[0]}.</h2>
                <p>
                  {user.role === 'patient'
                    ? 'Manage your healthcare journey from one place. Explain reports, explore care guides, and schedule visits.'
                    : user.role === 'doctor'
                    ? 'Coordinate consultations and manage availability.'
                    : 'Monitor the demonstration platform and doctor accounts.'}
                </p>
                {user.role === 'patient' && (
                  <div className="actions" style={{ marginTop: 12 }}>
                    <button className="light" onClick={() => go('Assistant')}>
                      Open Care Assistant <ArrowUpRight size={17} />
                    </button>
                    <button className="outline" style={{ background: '#ffffff22', color: '#fff', borderColor: '#ffffff55' }} onClick={() => go('Diseases & Care')}>
                      <BookOpen size={17} /> Explore Care Guides
                    </button>
                  </div>
                )}
              </div>
              <HeartPulse className="hero-icon" />
            </section>

            {user.role === 'patient' && (
              <>
                <div className="metrics">
                  {[
                    [CalendarDays, 'Appointments', upcoming],
                    [FileText, 'Medical reports', reports.length],
                    [Pill, 'Active reminders', meds.length],
                    [Clock, 'Reminders due', due]
                  ].map(([I, label, n]) => {
                    const Icon = I as typeof CalendarDays;
                    return (
                      <article className="metric" key={String(label)}>
                        <Icon size={21} />
                        <span>{String(label)}</span>
                        <strong>{String(n)}</strong>
                      </article>
                    );
                  })}
                </div>

                <section className="panel">
                  <h2>Quick actions</h2>
                  <div className="quick">
                    {nav.slice(1).map(([p, I]) => (
                      <button onClick={() => go(p)} key={p}>
                        <I />
                        {p}
                        <ArrowUpRight size={16} />
                      </button>
                    ))}
                  </div>
                </section>

                <section className="panel">
                  <h2>Daily medication reminders</h2>
                  {meds.length === 0 ? (
                    <p className="muted">No schedules yet. Add reminders based on your existing prescription.</p>
                  ) : (
                    meds.map((m) => (
                      <div className="slot" key={m.id}>
                        <div>
                          <strong>{m.name}</strong>
                          <small>
                            {m.time} · {m.taken ? 'Recorded' : m.due ? 'Due' : 'Scheduled'}
                          </small>
                        </div>
                        <button
                          className="outline"
                          disabled={m.taken || busy}
                          onClick={() =>
                            action(async () => {
                              await api('/medications/' + m.id + '/taken', post({}));
                            })
                          }
                        >
                          Mark taken
                        </button>
                      </div>
                    ))
                  )}
                </section>
              </>
            )}

            {user.role === 'doctor' && (
              <section className="panel">
                <h2>Clinic overview</h2>
                <p>{user.verified ? `${upcoming} active consultations` : 'Your account is awaiting administrator verification.'}</p>
                {user.verified && (
                  <button className="primary" onClick={() => go('Appointments')}>
                    Manage appointments
                  </button>
                )}
              </section>
            )}

            {user.role === 'admin' && stats && (
              <>
                <div className="metrics">
                  {[
                    ['Patients', stats.patients],
                    ['Doctors', stats.doctors],
                    ['Appointments', stats.appointments],
                    ['Agent runs', stats.agent_runs]
                  ].map(([l, n]) => (
                    <article className="metric" key={l}>
                      <Activity />
                      <span>{l}</span>
                      <strong>{n}</strong>
                    </article>
                  ))}
                </div>
                <section className="panel">
                  <h2>Doctor accounts</h2>
                  {stats.doctor_accounts.map((d) => (
                    <div className="slot" key={d.id}>
                      <div>
                        <strong>{d.name}</strong>
                        <small>{d.specialty} · {d.verified ? 'Verified' : 'Pending'}</small>
                      </div>
                      <button
                        className="outline"
                        disabled={busy}
                        onClick={() =>
                          action(async () => {
                            await api('/admin/doctors/' + d.id, patch({ verified: !d.verified }));
                          })
                        }
                      >
                        {d.verified ? 'Revoke' : 'Verify'}
                      </button>
                    </div>
                  ))}
                  <h3>Add doctor</h3>
                  <form
                    className="form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const form = e.currentTarget;
                      action(async () => {
                        await api('/admin/doctors', post(Object.fromEntries(f)));
                        form.reset();
                      });
                    }}
                  >
                    <label>
                      Name
                      <input name="name" required />
                    </label>
                    <label>
                      Specialty
                      <input name="specialty" required />
                    </label>
                    <label>
                      Email
                      <input name="email" type="email" required />
                    </label>
                    <label>
                      Temporary password
                      <input name="password" type="password" minLength={10} required />
                    </label>
                    <button className="primary" disabled={busy}>
                      Create doctor
                    </button>
                  </form>
                </section>
              </>
            )}
          </>
        )}

        {/* ASSISTANT PAGE */}
        {page === 'Assistant' && user.role === 'patient' && (
          <>
            <div className="banner">
              <ShieldCheck /> Educational assistance only. Not a clinical diagnosis or emergency service. All report analysis is powered by Groq multi-agent reasoning.
            </div>

            <div className="chat-layout">
              <section className="panel chat">
                <div className="section-title">
                  <Activity />
                  <div>
                    <h2>Care Assistant</h2>
                    <p>Six collaborating Groq AI workflow specialists</p>
                  </div>
                </div>

                {/* Animated multi-agent workflow visualizer when busy */}
                <AgentWorkflowAnimation busy={busy} />

                {history.length === 0 && !busy && (
                  <div className="empty">
                    <MessageSquare size={36} />
                    <h3>How can we assist you today?</h3>
                    <p>Select an uploaded lab report, ask about a medical concept, or coordinate an appointment.</p>
                    {['Explain my uploaded report', 'Find available doctor appointments', 'Show my medication reminders'].map((q) => (
                      <button className="prompt" key={q} onClick={() => setMessage(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {history.map((h, i) => (
                  <div key={i} className="conversation">
                    <div className="bubble question">{h.question}</div>
                    <div className={'bubble answer ' + (h.result.urgent ? 'urgent' : '')}>
                      {/* Zero literal asterisks formatted output */}
                      <FormattedAnswer text={h.result.answer} />
                      {h.result.sources.map((s) => (
                        <a key={s.url} target="_blank" rel="noreferrer" href={s.url}>
                          {s.title} ↗
                        </a>
                      ))}
                      {h.result.slots.map(bookSlot)}
                    </div>
                  </div>
                ))}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = message.trim();
                    if (!q) return;
                    action(async () => {
                      const r = await api<ChatResult>(
                        '/chat',
                        post({ message: q, report_id: reportId ? Number(reportId) : null })
                      );
                      setHistory((h) => [...h, { question: q, result: r }]);
                      setMessage('');
                    }, 'Workflow completed');
                  }}
                  className="composer"
                >
                  <label>
                    Attach an existing report
                    <select value={reportId} onChange={(e) => setReportId(e.target.value)}>
                      <option value="">No report selected</option>
                      {reports.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="compose-row">
                    <textarea
                      aria-label="Message"
                      value={message}
                      maxLength={2000}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Ask MediAssist about your report or health…"
                      required
                    />
                    <button className="primary" disabled={busy} aria-label="Send message">
                      <Send size={19} />
                    </button>
                  </div>
                </form>
              </section>

              {/* Enhanced Agent Activity Panel */}
              <section className="panel trace">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                  <div>
                    <h2 style={{ margin: 0, fontSize: 16 }}>Agent Activity</h2>
                    <p className="muted" style={{ fontSize: 11 }}>Multi-agent execution trace</p>
                  </div>
                  <span className="text-[10px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded border border-teal-200 font-semibold flex items-center gap-1">
                    <Cpu size={11} /> 6 Roles Active
                  </span>
                </div>

                {busy && (
                  <div className="p-3 my-2 rounded-lg bg-teal-50/70 border border-teal-200 text-xs text-teal-900 space-y-2">
                    <div className="flex items-center gap-2 font-semibold">
                      <Cpu size={14} className="animate-spin text-teal-700" />
                      <span>Coordinating Agent Specialists...</span>
                    </div>
                    <p className="text-[11px] text-teal-800">Groq LLM is evaluating intent, analyzing lab markers, and enforcing safety guardrails.</p>
                  </div>
                )}

                {history.at(-1)?.result.trace.map((t, i) => (
                  <div className="trace-item" key={i}>
                    <CheckCircle2 size={18} className="text-teal-600 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <strong className="text-xs text-slate-800 capitalize">{t.agent} Specialist</strong>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded">
                          {t.mode === 'crewai' ? 'Groq AI' : 'Offline'}
                        </span>
                      </div>
                      <small className="text-slate-600 block text-[11px] leading-tight mt-0.5">{t.detail}</small>
                      <small className="text-slate-400 block text-[10px] mt-0.5">Latency: {t.latency_ms} ms</small>
                    </div>
                  </div>
                ))}

                {history.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-slate-200 text-xs text-slate-600 flex justify-between">
                    <span>Total Latency</span>
                    <strong>{history.at(-1)?.result.latency_ms} ms</strong>
                  </div>
                )}
              </section>
            </div>
          </>
        )}

        {/* DISEASES & CARE LIBRARY PAGE */}
        {page === 'Diseases & Care' && user.role === 'patient' && (
          <>
            <section className="welcome" style={{ minHeight: 140, padding: '22px 28px' }}>
              <div>
                <span className="eyebrow">CLINICAL CARE & DISEASE DIRECTORY</span>
                <h2>Diseases & How They Are Taken Care Of</h2>
                <p>Evidence-based overviews, essential diagnostic lab biomarkers, and actionable daily lifestyle & clinical care guides.</p>
              </div>
              <BookOpen className="hero-icon" />
            </section>

            {/* Search & Category Filter */}
            <div className="panel" style={{ marginTop: 14, marginBottom: 14 }}>
              <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2 bg-white">
                <Search size={18} className="text-slate-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Search diseases, symptoms, or lab tests (e.g. Heart, Apo B, Diabetes, Thyroid, Anemia, hsCRP)..."
                  value={diseaseSearch}
                  onChange={(e) => setDiseaseSearch(e.target.value)}
                  style={{ border: 0, padding: 0, outline: 'none' }}
                />
                {diseaseSearch && (
                  <button onClick={() => setDiseaseSearch('')} style={{ background: 'transparent', padding: '0 4px', color: '#888' }}>
                    ×
                  </button>
                )}
              </div>

              <div className="filter-pills">
                {['All', 'Cardiology', 'Endocrinology', 'Hematology', 'Gastroenterology', 'Pulmonology', 'Nephrology'].map((cat) => (
                  <button
                    key={cat}
                    className={`filter-pill ${diseaseCategory === cat ? 'active' : ''}`}
                    onClick={() => setDiseaseCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <span className="text-xs text-slate-500">
                Showing {filteredDiseases.length} condition{filteredDiseases.length !== 1 ? 's' : ''} with comprehensive care guides.
              </span>
            </div>

            {/* Disease Cards Grid */}
            <div className="disease-grid">
              {filteredDiseases.map((d) => (
                <article key={d.id} className="disease-card">
                  <div className="disease-header">
                    <div>
                      <h3 style={{ fontSize: 16, margin: 0, color: '#09423c' }}>{d.name}</h3>
                      <small style={{ color: '#0d7467', fontWeight: 600 }}>{d.doctorSpecialty} Guidance</small>
                    </div>
                    <span className="disease-badge">{d.category}</span>
                  </div>

                  <p style={{ fontSize: 13, color: '#334e45', margin: 0, lineHeight: 1.5 }}>{d.overview}</p>

                  {/* Common Symptoms */}
                  <div>
                    <span className="text-xs font-semibold text-slate-700 block mb-1">Common Symptoms:</span>
                    <div className="disease-tags">
                      {d.symptoms.map((s, idx) => (
                        <span key={idx} className="disease-tag">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Key Biomarkers & Tests */}
                  <div>
                    <span className="text-xs font-semibold text-teal-900 block mb-1">Key Diagnostic Lab Tests:</span>
                    <div className="disease-tags">
                      {d.biomarkers.map((b, idx) => (
                        <span key={idx} className="disease-biomarker">
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Comprehensive Care Guide ("How It Is Taken Care Of") */}
                  <div className="disease-care-box">
                    <strong style={{ color: '#095046', fontSize: 12 }}>How It Is Taken Care Of:</strong>
                    <div>
                      <span className="font-semibold text-teal-950">🥗 Nutrition & Diet: </span>
                      <span className="text-slate-700">{d.diet}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-teal-950">🏃 Physical & Lifestyle: </span>
                      <span className="text-slate-700">{d.lifestyle}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-teal-950">💊 Medical Management: </span>
                      <span className="text-slate-700">{d.medicalCare}</span>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="actions" style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <button
                      className="primary"
                      style={{ fontSize: 12, padding: '7px 12px' }}
                      onClick={() => {
                        setMessage(`Explain how to manage and care for ${d.name}, and what my lab tests mean.`);
                        go('Assistant');
                      }}
                    >
                      <Sparkles size={14} /> Ask Assistant
                    </button>
                    <button
                      className="outline"
                      style={{ fontSize: 12, padding: '7px 12px' }}
                      onClick={() => {
                        go('Appointments');
                      }}
                    >
                      <Stethoscope size={14} /> Find {d.doctorSpecialty}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {/* APPOINTMENTS PAGE */}
        {page === 'Appointments' && (
          <>
            {user.role === 'doctor' && user.verified && (
              <section className="panel">
                <h2>Add availability</h2>
                <form
                  className="form-grid"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    action(async () => {
                      await api('/doctor/slots', post({ starts: new Date(String(f.get('starts'))).toISOString() }));
                    });
                  }}
                >
                  <label>
                    Local date and time
                    <input type="datetime-local" name="starts" required />
                  </label>
                  <button className="primary" disabled={busy}>
                    Add slot
                  </button>
                </form>
              </section>
            )}

            {user.role === 'patient' && (
              <section className="panel">
                <h2>Find an appointment</h2>
                <label>
                  Doctor
                  <select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)}>
                    <option value="">All doctors</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.specialty}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="slot-list">{slots.length ? slots.map(bookSlot) : <p className="muted">No available slots.</p>}</div>
              </section>
            )}

            <section className="panel">
              <h2>Appointment history</h2>
              {appointments.length === 0 && <p className="muted">No appointments yet.</p>}
              {appointments.map((a) => (
                <div className="appointment" key={a.id}>
                  <div className="slot">
                    <div>
                      <strong>{user.role === 'doctor' ? a.patient : a.doctor}</strong>
                      <small>{date(a.starts)} · {a.specialty}</small>
                    </div>
                    <span className="tag">{a.status}</span>
                  </div>
                  {a.notes && <p className="notes">{a.notes}</p>}
                  {a.status === 'booked' && (
                    <div className="actions">
                      <button
                        className="outline"
                        disabled={busy}
                        onClick={() => {
                          if (confirm('Cancel this appointment?'))
                            action(async () => {
                              await api('/appointments/' + a.id + '/cancel', patch({}));
                              if (user.role === 'patient') setSlots(await api('/slots'));
                            });
                        }}
                      >
                        Cancel
                      </button>
                      {user.role === 'doctor' && (
                        <>
                          <textarea
                            placeholder="Consultation summary"
                            value={notes[a.id] || ''}
                            onChange={(e) => setNotes({ ...notes, [a.id]: e.target.value })}
                          />
                          <button
                            className="primary"
                            disabled={busy || !notes[a.id]?.trim()}
                            onClick={() =>
                              action(async () => {
                                await api('/appointments/' + a.id + '/complete', patch({ notes: notes[a.id] }));
                              })
                            }
                          >
                            Complete visit
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </section>
          </>
        )}

        {/* MEDICAL REPORTS PAGE */}
        {page === 'Medical reports' && (
          <>
            <section className="panel">
              <h2>Upload a medical report</h2>
              <p className="muted">Text-based PDF, up to 5 MB and 30 pages. Automatic character normalization active.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const form = e.currentTarget;
                  action(async () => {
                    await api('/reports', { method: 'POST', body: f });
                    form.reset();
                  }, 'Report uploaded');
                }}
              >
                <label className="upload">
                  <Upload />
                  <input type="file" name="file" accept="application/pdf" required />
                </label>
                <button className="primary" disabled={busy}>
                  Upload PDF
                </button>
              </form>
            </section>

            <section className="panel">
              <h2>Your reports</h2>
              {reports.length === 0 && <p className="muted">No reports uploaded.</p>}
              {reports.map((r) => (
                <div className="appointment" key={r.id}>
                  <div className="slot">
                    <div>
                      <strong>{r.name}</strong>
                      <small>{date(r.created)}</small>
                    </div>
                    <FileText />
                  </div>
                  <p className="muted">{r.preview}</p>
                  <div className="actions">
                    <button
                      className="outline"
                      onClick={() => {
                        setReportId(String(r.id));
                        setMessage('what report says');
                        go('Assistant');
                      }}
                    >
                      Explain report
                    </button>
                    <button
                      className="outline"
                      onClick={async () => {
                        try {
                          const res = await fetch(base + '/reports/' + r.id + '/download', {
                            headers: { Authorization: 'Bearer ' + auth }
                          });
                          if (!res.ok) throw Error('Download failed');
                          const url = URL.createObjectURL(await res.blob());
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = r.name;
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                        } catch (e) {
                          setError((e as Error).message);
                        }
                      }}
                    >
                      <Download size={16} /> Download
                    </button>
                    <button
                      className="outline"
                      disabled={busy}
                      onClick={() => {
                        if (confirm('Delete this report?'))
                          action(async () => {
                            await api('/reports/' + r.id, { method: 'DELETE' });
                            if (reportId === String(r.id)) setReportId('');
                          });
                      }}
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </>
        )}

        {/* MEDICATIONS PAGE */}
        {page === 'Medications' && (
          <>
            <section className="panel">
              <h2>New medication reminder</h2>
              <p className="muted">Enter only a schedule already provided by your prescriber. This app does not recommend medicines or doses.</p>
              <form
                className="form-grid"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const form = e.currentTarget;
                  action(async () => {
                    await api('/medications', post(Object.fromEntries(f)));
                    form.reset();
                  });
                }}
              >
                <label>
                  Medication name
                  <input required name="name" maxLength={120} />
                </label>
                <label>
                  Existing prescription instructions
                  <input required name="instructions" maxLength={500} />
                </label>
                <label>
                  Daily reminder time
                  <input type="time" name="time" required />
                </label>
                <label>
                  Time zone
                  <input name="timezone" defaultValue={Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'} required />
                </label>
                <button className="primary" disabled={busy}>
                  <Plus size={18} /> Add reminder
                </button>
              </form>
            </section>

            <section className="panel">
              <h2>Daily schedules</h2>
              {meds.length === 0 && <p className="muted">No reminders yet.</p>}
              {meds.map((m) => (
                <div className="appointment" key={m.id}>
                  <div className="slot">
                    <div>
                      <strong>{m.name}</strong>
                      <small>{m.time} · {m.timezone}</small>
                    </div>
                    <span className="tag">{m.taken ? 'Recorded' : m.due ? 'Due' : 'Scheduled'}</span>
                  </div>
                  <p>{m.instructions}</p>
                  <div className="actions">
                    <button
                      className="primary"
                      disabled={m.taken || busy}
                      onClick={() =>
                        action(async () => {
                          await api('/medications/' + m.id + '/taken', post({}));
                        })
                      }
                    >
                      Mark taken
                    </button>
                    <button
                      className="outline"
                      disabled={busy}
                      onClick={() =>
                        action(async () => {
                          await api('/medications/' + m.id, { method: 'DELETE' });
                        })
                      }
                    >
                      Archive
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </>
        )}

        <footer>MediAssist · Educational healthcare coordination platform · Synthetic demo data only.</footer>
      </main>

      {pendingSlot && (
        <div className="modal-overlay" role="presentation">
          <section className="modal" role="dialog" aria-modal="true" aria-label="Confirm appointment">
            <h2>Confirm appointment</h2>
            <p>{pendingSlot.doctor} · {pendingSlot.specialty}</p>
            <p>{date(pendingSlot.starts)}</p>
            <p className="muted">Confirm to reserve this demonstration slot.</p>
            <div className="actions">
              <button className="outline" onClick={() => setPendingSlot(null)}>
                Back
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  action(async () => {
                    await api('/appointments', post({ slot_id: pendingSlot.id }));
                    setPendingSlot(null);
                    setSlots(await api('/slots' + (doctorFilter ? '?doctor_id=' + doctorFilter : '')));
                  }, 'Appointment booked')
                }
              >
                Confirm booking
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
