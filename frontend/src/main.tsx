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
  AlertCircle,
  Image as ImageIcon,
  Eye
} from 'lucide-react';
import './style.css';

type User = { id: number; name: string; email: string; role: string; specialty: string; verified: boolean };
type Slot = { id: number; doctor: string; specialty: string; starts: string };
type Appointment = Slot & { patient: string; status: string; notes: string; slot_id: number };
type Doctor = { id: number; name: string; specialty: string; verified?: boolean };
type Report = { id: number; name: string; created: string; preview: string; kind?: 'pdf' | 'image'; mime?: string };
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
  // CARDIOLOGY
  {
    id: 'cad',
    name: 'Coronary Artery Disease & Atherosclerosis',
    category: 'Cardiology',
    overview: 'Narrowing or blockage of the coronary arteries caused by the buildup of fatty plaques (atheroma), reducing oxygen and blood supply to the myocardium.',
    symptoms: ['Chest tightness or pressure (angina)', 'Shortness of breath on exertion', 'Fatigue', 'Pain radiating to left shoulder, arm, or jaw'],
    biomarkers: ['Apolipoprotein B (Apo B)', 'Cardio hsCRP', 'Lipid Profile (LDL, HDL, Triglycerides)', 'High-Sensitivity Troponin-I'],
    diet: 'Strict Mediterranean or DASH dietary pattern: abundant vegetables, legumes, whole grains, nuts, and omega-3 fatty acids. Limit saturated fats, trans fats, and excess dietary sodium.',
    lifestyle: '150+ minutes of moderate aerobic activity weekly. Zero tobacco use, stress reduction techniques (mindfulness/meditation), and 7-8 hours of quality sleep.',
    medicalCare: 'Cardiologist-guided lipid lowering (statins, ezetimibe), antiplatelet therapy (aspirin), blood pressure optimization, and periodic stress testing.',
    doctorSpecialty: 'Cardiology'
  },
  {
    id: 'hypertension',
    name: 'Essential Hypertension (High Blood Pressure)',
    category: 'Cardiology',
    overview: 'Chronic, persistent elevation of systemic arterial blood pressure (>= 130/80 mmHg), placing long-term mechanical strain on the heart, cerebral vessels, and kidneys.',
    symptoms: ['Frequently asymptomatic ("silent killer")', 'Occasional morning occipital headache', 'Lightheadedness', 'Mild visual haziness'],
    biomarkers: ['Systolic & Diastolic BP Readings', 'Serum Creatinine & eGFR', 'Serum Electrolytes (Sodium, Potassium)', 'Lipid Profile'],
    diet: 'DASH diet: sodium below 1,500-2,000 mg/day, high dietary potassium (spinach, bananas, sweet potatoes), rich in magnesium, and zero or minimal alcohol.',
    lifestyle: 'Daily brisk walking or cycling, weight reduction if BMI > 25, structured breathing exercises, and eliminating caffeinated stimulants before sleep.',
    medicalCare: 'Morning and evening home BP logging; consistent clinician-guided antihypertensives (ACE inhibitors, ARBs, calcium channel blockers, thiazides).',
    doctorSpecialty: 'Cardiology'
  },
  {
    id: 'heart_failure',
    name: 'Congestive Heart Failure (CHF)',
    category: 'Cardiology',
    overview: 'Complex clinical syndrome where the heart cannot pump sufficient blood to meet the metabolic demands of peripheral tissues, or can do so only at elevated filling pressures.',
    symptoms: ['Shortness of breath lying flat (orthopnea)', 'Swelling in ankles and lower legs (edema)', 'Sudden nocturnal breathlessness (PND)', 'Persistent cough with frothy sputum'],
    biomarkers: ['NT-proBNP / BNP (B-type Natriuretic Peptide)', 'Echocardiogram (Ejection Fraction - EF)', 'Serum Electrolytes', 'Serum Creatinine'],
    diet: 'Strict sodium restriction (< 1,500 mg/day) and daily fluid intake monitoring (typically 1.5 - 2.0 liters/day depending on clinical advice).',
    lifestyle: 'Daily morning weight checks (notify doctor if weight increases by > 2-3 lbs overnight), light walking within tolerance, elevation of legs when sitting.',
    medicalCare: 'Guideline-directed medical therapy (ARNI/ACEi, beta-blockers, MRA, SGLT2 inhibitors), loop diuretics (furosemide/torsemide), regular echocardiograms.',
    doctorSpecialty: 'Cardiology'
  },
  {
    id: 'afib',
    name: 'Atrial Fibrillation (A-Fib) & Arrhythmias',
    category: 'Cardiology',
    overview: 'Rapid, disorganized electrical signals in the upper chambers of the heart (atria), causing an irregular, often abnormally fast heartbeat and increasing stroke risk.',
    symptoms: ['Heart palpitations (fluttering or racing)', 'Fatigue and exercise intolerance', 'Lightheadedness or near-fainting', 'Mild chest discomfort'],
    biomarkers: ['12-Lead Electrocardiogram (ECG / EKG)', 'Holter / Cardiac Event Monitoring', 'Echocardiogram', 'Thyroid Stimulating Hormone (TSH)'],
    diet: 'Avoid binge alcohol consumption ("holiday heart"), moderate or eliminate energy drinks and high caffeine, maintain balanced potassium and magnesium intake.',
    lifestyle: 'Manage sleep apnea (a major trigger for A-Fib), treat chronic stress, engage in light-to-moderate physical activity, and avoid sudden extreme physical exhaustion.',
    medicalCare: 'Stroke risk stratification (CHA2DS2-VASc score); prescription anticoagulation (NOACs/DOACs: apixaban, rivaroxaban), rate control (beta-blockers) or rhythm control therapy.',
    doctorSpecialty: 'Cardiology'
  },
  {
    id: 'dyslipidemia',
    name: 'Hypercholesterolemia & Dyslipidemia',
    category: 'Cardiology',
    overview: 'Abnormal concentrations of circulating lipids in the blood, particularly high LDL-C, high triglycerides, and low HDL-C, accelerating arterial plaque formation.',
    symptoms: ['Silent and asymptomatic until an arterial vascular event occurs', 'Rarely tendon xanthomas or corneal arcus in severe familial types'],
    biomarkers: ['Lipid Panel (Total Cholesterol, LDL-C, HDL-C, Triglycerides)', 'Apolipoprotein B (Apo B)', 'Lipoprotein(a) [Lp(a)]', 'hsCRP'],
    diet: 'Eliminate trans fats, replace saturated fats with monounsaturated and polyunsaturated fats (avocado, olive oil, walnuts), consume 10g+ soluble fiber daily (oats, psyllium).',
    lifestyle: 'Aerobic exercise 30 minutes 5 days a week, smoking cessation (which directly raises protective HDL), and achieving a healthy abdominal waist circumference.',
    medicalCare: 'Clinician-directed statin therapy (atorvastatin, rosuvastatin), ezetimibe, PCSK9 inhibitors if refractory, and fasting lipid panel re-checks every 3-6 months.',
    doctorSpecialty: 'Cardiology'
  },
  {
    id: 'pad',
    name: 'Peripheral Artery Disease (PAD)',
    category: 'Cardiology',
    overview: 'Atherosclerotic narrowing of peripheral arteries, most commonly in the lower extremities, causing compromised blood flow during muscle contraction.',
    symptoms: ['Painful cramping in calves or thighs while walking that subsides with rest (claudication)', 'Coldness in lower leg or foot', 'Slow toenail growth', 'Weak pulse in legs'],
    biomarkers: ['Ankle-Brachial Index (ABI)', 'Arterial Doppler Ultrasound', 'Lipid Profile', 'HbA1c & Fasting Glucose'],
    diet: 'Cardiovascular heart-healthy diet low in saturated fats and refined sugars, with adequate hydration to support peripheral perfusion.',
    lifestyle: 'Structured, supervised walking therapy (walk until claudication onset, rest, repeat for 30-45 minutes), zero smoking, and meticulous daily foot inspection.',
    medicalCare: 'Antiplatelet therapy (aspirin or clopidogrel), high-intensity statin, cilostazol for claudication relief, and vascular surgical evaluation if limb-threatening.',
    doctorSpecialty: 'Cardiology'
  },

  // ENDOCRINOLOGY
  {
    id: 'diabetes',
    name: 'Type 2 Diabetes Mellitus',
    category: 'Endocrinology',
    overview: 'A metabolic disorder characterized by persistent hyperglycemia resulting from peripheral insulin resistance combined with progressive pancreatic beta-cell secretory failure.',
    symptoms: ['Increased thirst (polydipsia)', 'Frequent urination (polyuria)', 'Unexplained fatigue', 'Blurred vision', 'Slow-healing cuts', 'Tingling in hands/feet'],
    biomarkers: ['HbA1c (Glycated Hemoglobin)', 'Fasting Plasma Glucose', 'Post-Prandial Glucose', 'Urine Microalbumin/Creatinine Ratio (uACR)'],
    diet: 'Low-glycemic index meals with complex carbohydrates, abundant dietary fiber (35g+/day), lean proteins, and healthy monounsaturated fats. Avoid refined sugars and sodas.',
    lifestyle: 'Post-meal brisk walking (10-15 minutes), progressive resistance training 2-3 times per week, maintaining healthy body weight, and daily protective foot inspection.',
    medicalCare: 'Regular HbA1c testing every 3-6 months (target < 7% for most adults), adherence to prescribed oral agents (metformin, SGLT2i, GLP-1 RA) or insulin, annual retinal and renal exams.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'diabetes_t1',
    name: 'Type 1 Diabetes Mellitus',
    category: 'Endocrinology',
    overview: 'An autoimmune condition wherein the immune system destroys insulin-producing beta cells in the islets of Langerhans, resulting in absolute insulin deficiency.',
    symptoms: ['Rapid unexplained weight loss', 'Severe unquenchable thirst', 'Extreme exhaustion', 'Frequent urination', 'Ketone breath (fruity odor)', 'Nausea'],
    biomarkers: ['Fasting Blood Glucose', 'HbA1c', 'C-Peptide Levels (depleted)', 'Autoantibodies (Anti-GAD65, IA-2A, ZnT8A)', 'Urine/Blood Ketones'],
    diet: 'Precise carbohydrate counting matched to insulin dosing, balanced meals with consistent protein and healthy fats, avoiding unmonitored fasting.',
    lifestyle: 'Continuous Glucose Monitoring (CGM) surveillance, carrying emergency fast-acting glucose tablets at all times, planned physical exercise adjustments.',
    medicalCare: 'Life-long basal-bolus subcutaneous insulin replacement (injections or automated insulin pump), glucagon emergency kit, regular quarterly endocrinologist reviews.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'prediabetes',
    name: 'Prediabetes & Metabolic Syndrome',
    category: 'Endocrinology',
    overview: 'Blood glucose levels that are elevated above normal (HbA1c 5.7%-6.4%) but not yet meeting the diagnostic threshold for diabetes, coupled with central obesity and insulin resistance.',
    symptoms: ['Usually asymptomatic', 'Darkened velvety skin on neck/armpits (acanthosis nigricans)', 'Energy crashes after carb-heavy meals'],
    biomarkers: ['Fasting Glucose (100-125 mg/dL)', 'HbA1c (5.7% - 6.4%)', 'Fasting Insulin (HOMA-IR)', 'Triglyceride-to-HDL Ratio'],
    diet: 'Strict reduction of high-glycemic carbohydrates and added sugars. Emphasize whole vegetables, legumes, seeds, nuts, and clean lean proteins.',
    lifestyle: 'The Diabetes Prevention Program (DPP) demonstrates that losing 5-7% of initial body weight and doing 150 mins/week of exercise reduces diabetes progression risk by 58%.',
    medicalCare: 'Annual fasting glucose and HbA1c screening; physician-prescribed metformin in high-risk individuals; aggressive management of accompanying blood pressure and lipids.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'hypothyroid',
    name: 'Hypothyroidism (Underactive Thyroid)',
    category: 'Endocrinology',
    overview: 'Inadequate production of thyroid hormones (T3 and T4) by the thyroid gland, resulting in a systemic slowdown of basal metabolism and cellular energy production.',
    symptoms: ['Chronic fatigue and lethargy', 'Unexplained weight gain', 'Extreme cold sensitivity', 'Dry skin and brittle hair', 'Constipation', 'Depressed mood'],
    biomarkers: ['TSH (Thyroid Stimulating Hormone - elevated)', 'Free T4 (depleted)', 'Free T3', 'Anti-TPO Antibodies (Hashimoto autoimmune screening)'],
    diet: 'Nutrient-rich whole-food diet supplying adequate selenium (Brazil nuts, sunflower seeds), zinc, and adequate iodine. Avoid raw goitrogenic vegetables close to medication time.',
    lifestyle: 'Structured circadian sleep schedule, gentle progressive cardio and strength exercises to combat metabolic slowdown, keeping living spaces warmly regulated.',
    medicalCare: 'Daily synthetic thyroid hormone (Levothyroxine) taken strictly on an empty stomach with plain water 30-60 minutes before breakfast; TSH surveillance every 6-12 weeks until stable.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'hyperthyroid',
    name: 'Hyperthyroidism & Graves\' Disease',
    category: 'Endocrinology',
    overview: 'Excessive synthesis and secretion of thyroid hormones by the thyroid gland, accelerating metabolic rate and placing excess stress on the cardiac system.',
    symptoms: ['Unintentional rapid weight loss', 'Heat intolerance and profuse sweating', 'Hand tremors and nervousness', 'Rapid or irregular heart rate (tachycardia)', 'Bulging eyes (Graves ophthalmopathy)'],
    biomarkers: ['TSH (suppressed < 0.01)', 'Free T4 & Free T3 (elevated)', 'TRAb (TSH Receptor Antibodies)', 'Thyroid Ultrasound with Doppler'],
    diet: 'Calorically adequate diet to halt muscle wasting, adequate calcium and Vitamin D to prevent thyroid-induced bone loss; avoid high-iodine foods (seaweed, kelp, iodized supplements).',
    lifestyle: 'Strict avoidance of stimulants (caffeine, pre-workout formulas), stress reduction techniques to prevent sympathetic storm, protective eye care if ophthalmopathy present.',
    medicalCare: 'Antithyroid medications (Methimazole, Propylthiouracil), beta-blockers (propranolol) for symptom control, radioactive iodine ablation or thyroidectomy if indicated.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'pcos',
    name: 'Polycystic Ovary Syndrome (PCOS)',
    category: 'Endocrinology',
    overview: 'A common female endocrine condition characterized by ovulatory dysfunction, clinical or biochemical hyperandrogenism, and multi-follicular ovarian morphology.',
    symptoms: ['Irregular or absent menstrual cycles', 'Hirsutism (excess facial/body hair)', 'Persistent hormonal cystic acne', 'Male-pattern scalp hair thinning', 'Difficulty conceiving'],
    biomarkers: ['Total & Free Testosterone', 'DHEA-Sulfate', 'LH to FSH Ratio', 'Fasting Insulin & Glucose (HOMA-IR)', 'Pelvic Ultrasound'],
    diet: 'Anti-inflammatory low-glycemic dietary approach to address underlying hyperinsulinemia; high fiber, lean proteins, healthy fats, and minimal processed dairy.',
    lifestyle: 'Regular resistance training to improve peripheral insulin sensitivity, stress management to balance cortisol, and maintaining a healthy sleep schedule.',
    medicalCare: 'Gynecological or endocrine consultation: combined oral contraceptives, inositol supplements, metformin for insulin resistance, spironolactone for anti-androgen effects.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'obesity',
    name: 'Metabolic Obesity & Adiposity-Based Chronic Disease',
    category: 'Endocrinology',
    overview: 'A chronic, progressive relapsing neurobehavioral and metabolic disease characterized by abnormal or excessive adiposity impairing health and increasing risk of cardiometabolic complications.',
    symptoms: ['Excess body fat accumulation (BMI >= 30, increased waist circumference)', 'Shortness of breath on mild exertion', 'Joint pain in knees and lower back', 'Daytime sleepiness'],
    biomarkers: ['Body Mass Index (BMI) & Body Fat Percentage', 'Lipid Panel', 'Fasting Blood Glucose & HbA1c', 'High-Sensitivity CRP', 'Liver Enzymes'],
    diet: 'Sustained, nutrient-dense caloric deficit prioritizing whole foods, high protein (1.2-1.6g/kg) to preserve lean muscle mass, high soluble fiber, and elimination of ultra-processed food.',
    lifestyle: 'Daily progressive step targets (7,000-10,000 steps), structured progressive resistance training 3x/week, cognitive behavioral strategies for emotional eating, 7-8 hours sleep.',
    medicalCare: 'Comprehensive metabolic evaluation; FDA-approved anti-obesity medications (GLP-1/GIP receptor agonists: semaglutide, tirzepatide) or bariatric metabolic surgery under clinical care.',
    doctorSpecialty: 'General Medicine'
  },

  // HEMATOLOGY
  {
    id: 'anemia',
    name: 'Iron Deficiency Anemia',
    category: 'Hematology',
    overview: 'Depletion of functional body iron stores leading to impaired synthesis of hemoglobin, resulting in reduced oxygen-carrying capacity of red blood cells and tissue hypoxia.',
    symptoms: ['Noticeable pallor (pale inner eyelids, skin, nailbeds)', 'Severe fatigue and weakness', 'Shortness of breath with minimal exertion', 'Brittle spoon-shaped nails', 'Cold hands and feet'],
    biomarkers: ['Complete Blood Count (CBC - Low Hemoglobin, Low MCV, Low MCH)', 'Serum Ferritin (< 30 ng/mL indicates depletion)', 'Total Iron Binding Capacity (TIBC - high)', 'Serum Iron'],
    diet: 'Consume heme-iron foods (poultry, fish, lean meat) or non-heme iron (lentils, beans, spinach, fortified cereals) paired with Vitamin C (citrus, peppers) to enhance absorption. Avoid tea/coffee with meals.',
    lifestyle: 'Pace daily activities to conserve energy, avoid sudden intense physical exertion until hemoglobin stabilizes, investigate and resolve underlying cause of blood loss.',
    medicalCare: 'Oral elemental iron therapy (ferrous sulfate/fumarate/bisglycinate) taken as directed, often on alternate days to reduce GI side effects; follow-up CBC in 8-12 weeks.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'b12_anemia',
    name: 'Vitamin B12 & Folate Deficiency Anemia (Megaloblastic)',
    category: 'Hematology',
    overview: 'Anemia caused by impaired DNA synthesis in hematopoietic precursors due to deficient Vitamin B12 (cobalamin) or folate, producing abnormally large, fragile red blood cells (macrocytosis).',
    symptoms: ['Numbness or "pins and needles" in hands and feet (peripheral neuropathy)', 'Balance issues and unsteady gait', 'Smooth, tender red tongue (glossitis)', 'Memory fog and irritability'],
    biomarkers: ['CBC (Elevated MCV > 100 fL, Low Hemoglobin)', 'Serum Vitamin B12 Level (< 200 pg/mL)', 'Serum Folate Level', 'Methylmalonic Acid (MMA) & Homocysteine (elevated)'],
    diet: 'B12-rich foods (eggs, fortified dairy, nutritional yeast, fish, poultry). Strict vegans must consume fortified foods or daily cobalamin supplements.',
    lifestyle: 'Safety precautions to prevent falls if neuropathy/balance is impaired; avoid excessive alcohol consumption, which directly interferes with folate and B12 absorption.',
    medicalCare: 'Intramuscular hydroxocobalamin/cyanocobalamin injections or high-dose oral supplementation; investigation for pernicious anemia (intrinsic factor autoantibodies).',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'thalassemia',
    name: 'Thalassemia Minor & Hemoglobinopathies',
    category: 'Hematology',
    overview: 'Inherited genetic blood disorders characterized by reduced or absent synthesis of either the alpha or beta globin chains of adult hemoglobin, producing microcytic red blood cells.',
    symptoms: ['Mild asymptomatic anemia (in Thalassemia Minor/Trait)', 'Mild fatigue', 'Pale complexion', 'Enlarged spleen in moderate variants'],
    biomarkers: ['Hemoglobin Electrophoresis (Elevated HbA2 > 3.5% in Beta-Thal Minor)', 'CBC (Microcytosis MCV < 75 with normal/high RBC count)', 'Serum Ferritin (normal/high, distinguishing from iron deficiency)'],
    diet: 'Balanced nutritious diet; IMPORTANT: Avoid unnecessary iron supplements unless iron deficiency is confirmed by ferritin testing, as thalassemia patients risk iron overload.',
    lifestyle: 'Genetic counseling prior to family planning; maintain routine healthy activity and stay hydrated during illnesses.',
    medicalCare: 'Hematologist consultation; regular monitoring of blood counts; avoidance of iron toxicity; folic acid supplementation as advised by clinician.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'dvt',
    name: 'Deep Vein Thrombosis (DVT) & Venous Thromboembolism',
    category: 'Hematology',
    overview: 'Formation of an abnormal blood clot (thrombus) within a deep vein, most commonly in the calf or thigh, carrying the dangerous risk of embolization to the lungs (pulmonary embolism).',
    symptoms: ['Unilateral leg swelling and tightness', 'Deep calf tenderness or cramping pain', 'Warmth and localized erythema (redness) over the vein', 'Pain worsens when bending foot upwards'],
    biomarkers: ['Venous Duplex Compression Ultrasound', 'Plasma D-Dimer Test (high sensitivity, negative predictive value)', 'Coagulation Profile (PT/INR, aPTT)'],
    diet: 'Ensure optimal daily hydration; maintain consistent Vitamin K intake if taking warfarin (not required for modern direct oral anticoagulants).',
    lifestyle: 'Avoid prolonged immobility: take walking breaks every 1-2 hours on long flights or car trips; perform ankle-pump exercises; wear graduated medical compression stockings.',
    medicalCare: 'Immediate medical evaluation; therapeutic anticoagulation (DOACs: rivaroxaban, apixaban, or enoxaparin heparin bridge) for 3-6+ months; screening for thrombophilia.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'thrombocytopenia',
    name: 'Immune Thrombocytopenia (ITP) & Low Platelets',
    category: 'Hematology',
    overview: 'An autoimmune condition wherein antibodies target and destroy circulating platelets, resulting in subnormal platelet counts and impaired blood clotting ability.',
    symptoms: ['Easy or unexplained bruising (purpura)', 'Pinpoint reddish-purple spots on lower legs (petechiae)', 'Frequent spontaneous nosebleeds (epistaxis)', 'Bleeding gums with tooth brushing'],
    biomarkers: ['Complete Blood Count (Platelet count < 100,000 /uL)', 'Peripheral Blood Smear', 'Coagulation Profile', 'Viral Screening (Hepatitis C, HIV, H. pylori)'],
    diet: 'Balanced, gentle diet avoiding rough hard foods that could abrade oral mucosa; avoid alcohol which can impair bone marrow thrombopoiesis.',
    lifestyle: 'Avoid contact sports and activities carrying head trauma or laceration risk; use a soft-bristle toothbrush; avoid over-the-counter NSAIDs (aspirin, ibuprofen) which impair platelet function.',
    medicalCare: 'Hematology management: observation if platelets > 30,000 without bleeding; corticosteroids, IVIG, or thrombopoietin receptor agonists (TPO-RAs) for severe bleeding risk.',
    doctorSpecialty: 'General Medicine'
  },

  // GASTROENTEROLOGY
  {
    id: 'nafld',
    name: 'Metabolic Dysfunction-Associated Steatotic Liver (MASLD / NAFLD)',
    category: 'Gastroenterology',
    overview: 'Pathological buildup of triglyceride droplets within hepatocytes (steatosis) without excessive alcohol consumption, tightly linked to visceral adiposity and insulin resistance.',
    symptoms: ['Predominantly asymptomatic', 'Vague upper right quadrant abdominal fullness or dull ache', 'General fatigue and lethargy'],
    biomarkers: ['Liver Function Tests (SGPT/ALT, SGOT/AST, GGT)', 'FIB-4 Index / FibroScan (transient elastography)', 'Lipid Profile', 'Fasting Blood Glucose'],
    diet: 'Strictly avoid high-fructose corn syrup, sugary sodas, and ultra-processed baked goods. Adopt a Mediterranean diet rich in extra virgin olive oil, green tea, cruciferous greens, and legumes.',
    lifestyle: 'A 7-10% sustained reduction in body weight has been clinically proven to resolve hepatic steatosis and reduce fibrosis. 30 minutes of aerobic exercise daily.',
    medicalCare: 'Gastroenterology/Hepatology evaluation; monitoring liver enzymes every 6 months; cardiovascular risk factor optimization; avoidance of unverified herbal liver detox supplements.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'gerd',
    name: 'Gastroesophageal Reflux Disease (GERD) & Acid Reflux',
    category: 'Gastroenterology',
    overview: 'Chronic mucosal damage caused by retrograde flow of acidic gastric contents across an incompetent lower esophageal sphincter (LES) into the esophagus.',
    symptoms: ['Burning sensation in the center of the chest (heartburn)', 'Acid regurgitation into throat', 'Difficulty swallowing (dysphagia)', 'Chronic dry cough or morning hoarseness'],
    biomarkers: ['Upper Gastrointestinal Endoscopy (EGD)', '24-Hour Ambulatory Esophageal pH/Impedance Study', 'Barium Swallow Radiography'],
    diet: 'Eat smaller, frequent meals. Avoid trigger foods: high-fat fried items, peppermint, chocolate, citrus, tomatoes, garlic, onions, and carbonated beverages.',
    lifestyle: 'Elevate the head of the bed by 6 inches (using bed risers, not just pillows); refrain from lying down for at least 3 hours after eating; maintain a healthy weight.',
    medicalCare: 'Medical therapy with Proton Pump Inhibitors (omeprazole, pantoprazole) or H2 blockers; surveillance endoscopy if Barrett\'s esophagus is suspected.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'ibs',
    name: 'Irritable Bowel Syndrome (IBS)',
    category: 'Gastroenterology',
    overview: 'A common disorder of gut-brain interaction (DGBI) characterized by recurrent abdominal pain associated with defecation or a change in bowel habits (diarrhea, constipation, or alternating).',
    symptoms: ['Cramping abdominal pain relieved after bowel movements', 'Excessive bloating and gas', 'Diarrhea (IBS-D), constipation (IBS-C), or mixed (IBS-M)', 'Sensation of incomplete evacuation'],
    biomarkers: ['Fecal Calprotectin (to rule out Inflammatory Bowel Disease)', 'Celiac Serology (tTG-IgA)', 'Complete Blood Count (rule out anemia)', 'Stool routine and occult blood'],
    diet: 'Structured Low-FODMAP diet under dietitian supervision: temporary elimination and systematic reintroduction of fermentable oligosaccharides, disaccharides, monosaccharides, and polyols.',
    lifestyle: 'Gut-directed hypnotherapy or cognitive behavioral therapy (CBT), regular physical activity, stress management, and adequate soluble fiber (psyllium husk).',
    medicalCare: 'Gastroenterologist guidance: antispasmodics for pain, peppermint oil capsules, targeted prokinetics or laxatives (polyethylene glycol) for IBS-C, or rifaximin/loperamide for IBS-D.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'ibd',
    name: 'Inflammatory Bowel Disease (Crohn\'s & Ulcerative Colitis)',
    category: 'Gastroenterology',
    overview: 'Chronic autoimmune inflammatory conditions of the gastrointestinal tract: Crohn\'s disease affects any segment transmurally; Ulcerative Colitis affects the colonic mucosa continuously.',
    symptoms: ['Chronic bloody diarrhea with mucus', 'Severe abdominal cramping', 'Unintentional weight loss and malabsorption', 'Low-grade fever and joint aches', 'Urgent bowel movements'],
    biomarkers: ['Fecal Calprotectin (elevated inflammatory marker)', 'Colonoscopy with mucosal biopsies', 'C-Reactive Protein (CRP) & ESR', 'CBC (anemia screening)'],
    diet: 'High-calorie, easily digestible meals during flares (low residue); avoidance of personal trigger foods; meeting micronutrient targets (calcium, iron, Vitamin D).',
    lifestyle: 'Stress mitigation (stress triggers flares), smoking cessation (crucial in Crohn\'s disease), joining patient support groups, and maintaining adequate hydration during diarrhea.',
    medicalCare: 'Specialist gastroenterology care: 5-ASAs (mesalamine), corticosteroids for acute flares, immunomodulators (azathioprine), or biologic therapies (anti-TNF, anti-integrin agents).',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'peptic_ulcer',
    name: 'Peptic Ulcer Disease & H. Pylori Gastritis',
    category: 'Gastroenterology',
    overview: 'Focal mucosal defect in the stomach (gastric ulcer) or first part of small intestine (duodenal ulcer), most commonly caused by Helicobacter pylori bacterial infection or NSAID use.',
    symptoms: ['Burning epigastric pain typically between meals or at night', 'Temporary relief with antacids or food', 'Early satiety and bloating', 'Nausea and dark tarry stools if bleeding'],
    biomarkers: ['H. Pylori Stool Antigen Test or Urea Breath Test', 'Esophagogastroduodenoscopy (EGD) with biopsy', 'Fecal Occult Blood Test', 'Complete Blood Count'],
    diet: 'Eat regular, moderate meals; avoid smoking, alcohol, and excessive caffeine which stimulate acid secretion and irritate the gastric lining.',
    lifestyle: 'Strict avoidance of nonsteroidal anti-inflammatory drugs (NSAIDs like ibuprofen, naproxen, aspirin); manage psychological stress.',
    medicalCare: 'Quadruple or triple antibiotic eradication therapy for H. pylori (e.g., PPI + clarithromycin + amoxicillin/metronidazole); PPI therapy for 4-8 weeks to allow mucosal healing.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'gallstones',
    name: 'Gallstone Disease (Cholelithiasis & Biliary Colic)',
    category: 'Gastroenterology',
    overview: 'Hardened deposits of digestive fluid (cholesterol or bilirubin stones) that form in the gallbladder, causing episodic biliary duct obstruction and severe upper abdominal pain.',
    symptoms: ['Sudden, intensifying pain in the upper right quadrant or epigastrium (biliary colic)', 'Pain radiating to right shoulder blade or back', 'Nausea and vomiting following fatty meals'],
    biomarkers: ['Abdominal Ultrasound (gold standard for stones)', 'Liver Function Tests (Bilirubin, Alkaline Phosphatase, ALT)', 'Serum Amylase & Lipase (rule out pancreatitis)'],
    diet: 'Low-fat, high-fiber dietary pattern; avoid large, greasy, fried meals that trigger vigorous gallbladder contractions and stone impaction.',
    lifestyle: 'Avoid rapid, extreme weight loss (which promotes stone formation by increasing biliary cholesterol saturation); maintain regular physical activity.',
    medicalCare: 'Gastroenterologist or surgical consultation: elective laparoscopic cholecystectomy for symptomatic stones; emergency care if fever/jaundice (cholecystitis/cholangitis) develops.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'celiac',
    name: 'Celiac Disease & Gluten-Sensitive Enteropathy',
    category: 'Gastroenterology',
    overview: 'An immune-mediated systemic disorder triggered by dietary gluten ingestion in genetically susceptible individuals, causing immune destruction of the small intestinal villi.',
    symptoms: ['Chronic diarrhea or foul-smelling loose stools', 'Abdominal distension and pain', 'Weight loss and malabsorption', 'Itchy blistering skin rash (Dermatitis Herpetiformis)', 'Fatigue'],
    biomarkers: ['Tissue Transglutaminase IgA (tTG-IgA) with total IgA', 'Endomysial Antibodies (EMA-IgA)', 'Upper Endoscopy with Duodenal Biopsies (villous atrophy)'],
    diet: 'Strict, lifelong 100% gluten-free diet: eliminate all wheat, barley, rye, and cross-contaminated oats. Check labels for hidden gluten in sauces, dressings, and medications.',
    lifestyle: 'Kitchen precautions to eliminate gluten cross-contamination (separate toasters, cutting boards, cookware); join certified celiac patient advocacy groups.',
    medicalCare: 'Follow-up serology to verify antibody normalization; baseline bone density DEXA scan (osteopenia screening); monitoring for nutrient deficiencies (iron, B12, folate, Vitamin D).',
    doctorSpecialty: 'General Medicine'
  },

  // PULMONOLOGY
  {
    id: 'asthma',
    name: 'Bronchial Asthma',
    category: 'Pulmonology',
    overview: 'A chronic inflammatory disease of the airways characterized by bronchial hyperresponsiveness, mucosal edema, mucus hypersecretion, and variable airflow obstruction.',
    symptoms: ['Recurrent wheezing', 'Shortness of breath especially during exercise or nighttime', 'Chest tightness', 'Persistent dry or spasmodic cough'],
    biomarkers: ['Spirometry (FEV1 / FVC ratio, Bronchodilator reversibility)', 'Peak Expiratory Flow (PEF)', 'Absolute Eosinophil Count', 'Serum IgE levels'],
    diet: 'Anti-inflammatory diet rich in antioxidants (Vitamin C, E, beta-carotene), magnesium-rich nuts, and fresh produce. Be mindful of food preservatives like sulfites if asthma is sensitive.',
    lifestyle: 'Identify and eliminate environmental triggers: dust mites (hypoallergenic mattress covers), mold, pet dander, tobacco smoke, and sudden cold air exposure (wear a scarf over mouth/nose).',
    medicalCare: 'Dual inhaler management: daily maintenance controller (inhaled corticosteroid / LABA) and quick-relief rescue inhaler (albuterol/salbutamol). Master proper spacer technique and maintain an Asthma Action Plan.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'copd',
    name: 'Chronic Obstructive Pulmonary Disease (COPD & Emphysema)',
    category: 'Pulmonology',
    overview: 'A progressive, life-limiting lung condition characterized by chronic bronchitis and emphysematous alveolar destruction leading to persistent, non-reversible airflow limitation.',
    symptoms: ['Progressive exertional breathlessness', 'Chronic productive cough with daily sputum', 'Frequent winter chest infections', 'Wheezing and fatigue'],
    biomarkers: ['Post-Bronchodilator Spirometry (FEV1/FVC < 0.70 confirms airflow limitation)', 'Pulse Oximetry & Arterial Blood Gas (ABG)', 'Chest CT Scan', 'Alpha-1 Antitrypsin Level'],
    diet: 'Calorie-dense, high-protein meals if underweight; smaller frequent meals to avoid diaphragmatic fullness; staying well-hydrated to thin bronchial mucus secretions.',
    lifestyle: 'Immediate smoking cessation is the single most effective intervention to halt lung decline. Pulmonary rehabilitation exercise training and breathing techniques (pursed-lip breathing).',
    medicalCare: 'Long-acting bronchodilator inhalers (LAMA + LABA dual therapy), annual influenza and pneumococcal vaccinations, supplemental home oxygen if chronic hypoxemia is present.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'osa',
    name: 'Obstructive Sleep Apnea (OSA)',
    category: 'Pulmonology',
    overview: 'Repetitive episodes of upper airway collapse during sleep, resulting in recurrent nocturnal hypoxemia, sympathetic nervous system surges, and sleep fragmentation.',
    symptoms: ['Loud habitual snoring interrupted by silent pauses', 'Choking or gasping sensations during sleep', 'Excessive daytime sleepiness and morning headache', 'Poor concentration and mood changes'],
    biomarkers: ['Overnight Polysomnography (Sleep Study - Apnea-Hypopnea Index AHI)', 'Home Sleep Apnea Testing (HSAT)', 'Nocturnal Pulse Oximetry'],
    diet: 'Weight management diet: reducing body mass substantially decreases pharyngeal fat deposits and airway collapsibility. Avoid heavy evening meals and alcohol before bed.',
    lifestyle: 'Avoid back sleeping (positional therapy: side sleeping); avoid sedatives, sleeping pills, and alcohol which relax airway dilator muscles.',
    medicalCare: 'Gold standard therapy: Continuous Positive Airway Pressure (CPAP) device used nightly; oral mandibular advancement appliances for mild-to-moderate cases; ENT evaluation.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'pneumonia',
    name: 'Community-Acquired Pneumonia & Lower Respiratory Infection',
    category: 'Pulmonology',
    overview: 'Acute infection and inflammatory consolidation of the pulmonary parenchyma (alveolar sacs) caused by bacterial, viral, or atypical pathogens.',
    symptoms: ['High fever with chills and rigors', 'Productive cough with purulent green/yellow or rust-colored sputum', 'Pleuritic chest pain (sharp pain with deep breathing)', 'Shortness of breath'],
    biomarkers: ['Chest X-ray (infiltrate or consolidation)', 'Complete Blood Count (Leukocytosis with left shift)', 'C-Reactive Protein (CRP) & Procalcitonin', 'Sputum Culture & Gram Stain'],
    diet: 'High-protein broths, abundant warm fluids to prevent dehydration, and easily digestible nutrient-dense foods to support immune response.',
    lifestyle: 'Total bed rest during the febrile acute phase; deep breathing exercises and early mobilization once recovering to clear secretions; avoid smoke exposure.',
    medicalCare: 'Empiric or culture-guided antibiotic therapy (amoxicillin-clavulanate, azithromycin, or respiratory fluoroquinolones); supplemental oxygen if SpO2 < 92%; hospitalize if CURB-65 score elevated.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'allergic_rhinitis',
    name: 'Allergic Rhinitis & Chronic Sinusitis',
    category: 'Pulmonology',
    overview: 'IgE-mediated inflammatory condition of the nasal mucosal lining provoked by airborne aeroallergens, often accompanied by secondary sinus ostium obstruction.',
    symptoms: ['Repetitive paroxysmal sneezing', 'Clear watery nasal discharge (rhinorrhea)', 'Nasal congestion and mouth breathing', 'Itchy watery eyes and post-nasal drip cough'],
    biomarkers: ['Serum Specific IgE (RAST Allergy Panel)', 'Skin Prick Allergy Testing', 'Nasal Endoscopy / Sinus CT Scan (for chronic sinusitis)'],
    diet: 'Anti-inflammatory diet; identify and avoid any cross-reactive food allergens (pollen-food allergy syndrome, like apples with birch pollen).',
    lifestyle: 'Nasal saline irrigations (neti pot with distilled/sterile water), HEPA air filters in bedroom, keep windows closed during high pollen counts, wash bedding weekly in hot water.',
    medicalCare: 'First-line therapy: daily intranasal corticosteroid spray (fluticasone, mometasone) with proper outward aiming; non-sedating oral antihistamines (cetirizine, fexofenadine).',
    doctorSpecialty: 'General Medicine'
  },

  // NEPHROLOGY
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
  },
  {
    id: 'kidney_stones',
    name: 'Nephrolithiasis (Kidney Stones & Renal Colic)',
    category: 'Nephrology',
    overview: 'Formation of crystalline mineral aggregates in the renal calyces or pelvis (calcium oxalate, uric acid, struvite, cystine) that can obstruct the ureter.',
    symptoms: ['Severe, excruciating flank pain radiating to groin (renal colic)', 'Blood in the urine (gross or microscopic hematuria)', 'Nausea and vomiting during pain spikes', 'Urinary frequency and urgency'],
    biomarkers: ['Non-contrast Helical CT of Abdomen/Pelvis (gold standard)', 'Urinalysis (RBCs, crystals, pH)', 'Stone Chemical Composition Analysis', '24-Hour Urine Metabolic Profile'],
    diet: 'Drink 2.5 to 3.0 liters of water daily to maintain clear, dilute urine. For calcium oxalate stones: moderate dietary calcium intake (do not restrict), reduce high-oxalate foods (spinach, almonds), limit sodium and animal protein.',
    lifestyle: 'Consistent hydration throughout the day and before sleep; avoid dehydration during exercise or hot weather; strain urine to catch stones for analysis.',
    medicalCare: 'Acute medical expulsion therapy (tamsulosin alpha-blocker), analgesia (ketorolac / paracetamol); urological intervention (shock wave lithotripsy ESWL or ureteroscopy) for stones > 5-6 mm.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'uti',
    name: 'Urinary Tract Infection (UTI) & Acute Cystitis',
    category: 'Nephrology',
    overview: 'Bacterial colonization and inflammation of the lower urinary tract mucosa (bladder and urethra), most commonly caused by uropathogenic Escherichia coli (UPEC).',
    symptoms: ['Sharp burning sensation with urination (dysuria)', 'Urgent and frequent need to urinate', 'Cloudy or pungent-smelling urine', 'Suprapubic pelvic pressure or ache'],
    biomarkers: ['Urinalysis (positive leukocyte esterase and nitrites, microscopic WBCs)', 'Urine Culture & Sensitivity (colony count >= 10^5 CFU/mL)', 'Complete Blood Count if systemic fever'],
    diet: 'Drink plenty of water to naturally flush bacteria from the urinary tract. Unsweetened cranberry extracts containing proanthocyanidins may help prevent bacterial adherence.',
    lifestyle: 'Urinate promptly when the urge arises; wipe from front to back; urinate shortly after sexual intercourse; avoid scented feminine hygiene washes.',
    medicalCare: 'Targeted antibiotic therapy based on local antibiogram (nitrofurantoin, fosfomycin, or trimethoprim-sulfamethoxazole); seek urgent care if flank pain or high fever develops (pyelonephritis risk).',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'bph',
    name: 'Benign Prostatic Hyperplasia (BPH)',
    category: 'Nephrology',
    overview: 'Non-malignant glandular and stromal proliferation of the prostate transition zone in aging men, compressing the prostatic urethra and impeding normal bladder emptying.',
    symptoms: ['Weak or intermittent urinary stream (hesitancy)', 'Frequent nighttime waking to urinate (nocturia)', 'Feeling of incomplete bladder emptying', 'Sudden urgency to void'],
    biomarkers: ['Prostate-Specific Antigen (Serum PSA)', 'International Prostate Symptom Score (IPSS)', 'Post-Void Residual (PVR) Urine Volume via Ultrasound', 'Uroflowmetry'],
    diet: 'Avoid heavy fluid intake in the 2 hours before bedtime; reduce evening caffeine and alcohol consumption which irritate the detrusor muscle.',
    lifestyle: 'Double voiding technique (voiding, waiting a moment, and voiding again); avoid over-the-counter decongestants (pseudoephedrine) and antihistamines which worsen urinary retention.',
    medicalCare: 'Alpha-1 adrenergic blockers (tamsulosin, silodosin) to relax smooth muscle; 5-alpha reductase inhibitors (finasteride, dutasteride) to reduce prostate volume; minimally invasive urology procedures if refractory.',
    doctorSpecialty: 'General Medicine'
  },

  // NEUROLOGY
  {
    id: 'migraine',
    name: 'Migraine & Chronic Headache Disorders',
    category: 'Neurology',
    overview: 'A neurovascular disorder characterized by recurrent attacks of moderate-to-severe throbbing head pain, sensory hypersensitivity, and cortical spreading depression.',
    symptoms: ['Unilateral throbbing or pulsating head pain', 'Extreme sensitivity to light (photophobia) and sound', 'Nausea and vomiting', 'Visual aura (zigzag lines, blind spots) 20-30 mins prior'],
    biomarkers: ['Clinical Diagnostic Criteria (ICHD-3)', 'Brain MRI / CT (to rule out secondary intracranial pathology if red flags present)'],
    diet: 'Identify and avoid individual dietary triggers (aged cheeses, nitrates in processed meats, MSG, artificial sweeteners, red wine); maintain regular meal timing to prevent hypoglycemia.',
    lifestyle: 'Maintain consistent sleep schedules (irregular sleep triggers attacks), daily stress management, progressive muscle relaxation, and staying well hydrated.',
    medicalCare: 'Acute abortive therapy: 5-HT1B/1D receptor agonists (triptans: sumatriptan, rizatriptan) or gepants taken at earliest pain onset; preventive therapy (beta-blockers, topiramate, CGRP monoclonal antibodies) for frequent attacks.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'stroke_tia',
    name: 'Cerebrovascular Disease & Stroke / TIA Prevention',
    category: 'Neurology',
    overview: 'Acute focal neurological deficit resulting from impaired cerebral blood supply: ischemic stroke (thrombotic/embolic arterial occlusion) or transient ischemic attack (temporary reversible ischemia).',
    symptoms: ['FAST Warning Signs: Facial drooping, Arm weakness, Slurred speech, Time to call emergency services', 'Sudden loss of balance or coordination', 'Sudden visual loss in one eye'],
    biomarkers: ['Brain MRI (Diffusion-Weighted Imaging DWI)', 'CT Angiography of Head and Neck', 'Carotid Doppler Ultrasound', 'Echocardiogram (cardioembolic source)', 'Coagulation Profile & Lipid Panel'],
    diet: 'Mediterranean neuroprotective diet rich in leafy vegetables, berries, olive oil, and oily fish; sodium restriction (< 1,500 mg/day) for blood pressure control.',
    lifestyle: 'Total cessation of smoking, 30 mins moderate daily cardio, avoidance of sedentary behavior, and tight management of weight and sleep apnea.',
    medicalCare: 'Emergency care for acute symptoms (IV thrombolysis / mechanical thrombectomy within therapeutic window); secondary prevention with antiplatelets (aspirin, clopidogrel), high-intensity statin, and antihypertensives.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'epilepsy',
    name: 'Epilepsy & Seizure Disorders',
    category: 'Neurology',
    overview: 'A neurological disorder characterized by an enduring predisposition to generate spontaneous epileptic seizures due to abnormal, hypersynchronous neuronal firing in the brain.',
    symptoms: ['Generalized tonic-clonic convulsions with loss of consciousness', 'Focal seizures with altered awareness or involuntary twitching', 'Brief blank staring spells (absence seizures)', 'Post-ictal confusion and fatigue'],
    biomarkers: ['Electroencephalogram (EEG - sleep-deprived and video EEG)', 'High-resolution Brain MRI (epilepsy protocol: hippocampal sclerosis, cortical dysplasia)', 'Serum Antiepileptic Drug Levels'],
    diet: 'Standard balanced nutrition. In drug-resistant pediatric/adult epilepsy, specialized Ketogenic or Modified Atkins Diet strictly under a specialized clinical dietitian.',
    lifestyle: 'Consistent sleep hygiene (sleep deprivation is the #1 seizure trigger); avoid flashing strobe lights if photosensitive; avoid swimming or bathing alone; avoid alcohol.',
    medicalCare: 'Neurologist-guided anti-seizure medication (levetiracetam, lamotrigine, sodium valproate, carbamazepine); strict daily medication adherence; seizure safety precautions.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'parkinsons',
    name: 'Parkinson\'s Disease & Movement Disorders',
    category: 'Neurology',
    overview: 'A neurodegenerative movement disorder characterized by progressive loss of dopaminergic neurons in the substantia nigra pars compacta and accumulation of alpha-synuclein Lewy bodies.',
    symptoms: ['Resting tremor (pill-rolling tremor of hands)', 'Bradykinesia (generalized slowness of movement)', 'Cogwheel muscle rigidity', 'Postural instability and shuffling gait', 'Soft speech (hypophonia)'],
    biomarkers: ['Clinical Neurological Examination (MDS-UPDRS scale)', 'DaTscan (Dopamine Transporter SPECT Imaging)', 'Brain MRI (to rule out secondary parkinsonism)'],
    diet: 'High-fiber diet and ample fluids to manage common autonomic constipation; if taking levodopa, separate dietary protein intake from medication timing to prevent competition for intestinal absorption.',
    lifestyle: 'Intensive physical therapy and exercise (cycling, boxing, tai chi, dance therapy) have proven neuroprotective effects on motor function and balance; home fall-prevention modifications.',
    medicalCare: 'Neurologist-directed dopamine replacement therapy (Levodopa-Carbidopa), dopamine agonists (pramipexole), MAO-B inhibitors (rasagiline), and Deep Brain Stimulation (DBS) for motor fluctuations.',
    doctorSpecialty: 'General Medicine'
  },

  // RHEUMATOLOGY
  {
    id: 'osteoarthritis',
    name: 'Osteoarthritis (Degenerative Joint Disease)',
    category: 'Rheumatology',
    overview: 'Non-inflammatory, wear-and-tear degeneration of articular cartilage accompanied by subchondral bone remodeling, osteophyte formation, and joint space narrowing.',
    symptoms: ['Joint aching and stiffness that worsens with prolonged use and relieves with rest', 'Morning joint stiffness lasting < 30 minutes', 'Joint crackling or crunching (crepitus)', 'Decreased joint range of motion'],
    biomarkers: ['Plain Weight-Bearing Radiographs (Joint space narrowing, subchondral sclerosis, osteophytes)', 'Normal inflammatory markers (CRP and ESR typically normal)'],
    diet: 'Anti-inflammatory whole-food diet; achieving and maintaining healthy body weight is critical (each 1 lb of weight lost reduces 4 lbs of pressure on knee joints).',
    lifestyle: 'Low-impact joint-friendly aerobic exercise (swimming, aquatic therapy, stationary cycling) and quadriceps/hamstring muscle strengthening.',
    medicalCare: 'First-line topical NSAIDs (diclofenac gel), oral paracetamol or short-course NSAIDs, physical therapy, intra-articular corticosteroid or hyaluronic acid injections; orthopedic joint replacement if end-stage.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'rheumatoid_arthritis',
    name: 'Rheumatoid Arthritis (Autoimmune Polyarthritis)',
    category: 'Rheumatology',
    overview: 'A systemic autoimmune disorder characterized by chronic destructive synovial inflammation (synovitis) leading to articular cartilage degradation, bone erosions, and joint deformities.',
    symptoms: ['Symmetric joint swelling, warmth, and pain (especially hands, wrists, feet)', 'Prolonged morning joint stiffness lasting > 1 hour', 'Chronic fatigue and low-grade fevers', 'Subcutaneous rheumatoid nodules'],
    biomarkers: ['Rheumatoid Factor (RF)', 'Anti-Cyclic Citrullinated Peptide Antibodies (Anti-CCP - highly specific)', 'C-Reactive Protein (CRP) & Erythrocyte Sedimentation Rate (ESR)', 'Joint Ultrasound / MRI'],
    diet: 'Mediterranean anti-inflammatory diet high in omega-3 fatty acids (salmon, flaxseeds, walnuts) which have mild anti-inflammatory properties.',
    lifestyle: 'Gentle range-of-motion exercises to maintain flexibility; balance activity with rest periods during active disease flares; avoid smoking (which worsens RA progression).',
    medicalCare: 'Early initiation of Disease-Modifying Antirheumatic Drugs (DMARDs: methotrexate, leflunomide, sulfasalazine) or biologic therapies (anti-TNF, IL-6 inhibitors, JAK inhibitors) under a rheumatologist.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'gout',
    name: 'Gout & Hyperuricemia',
    category: 'Rheumatology',
    overview: 'A metabolic inflammatory arthritis caused by deposition of monosodium urate monohydrate crystals within articular and periarticular tissues due to chronic hyperuricemia.',
    symptoms: ['Sudden, excruciating joint pain and erythema, classically in the big toe (podagra)', 'Affected joint is swollen, shiny, hot, and exquisitely tender to light touch', 'Fever during acute attacks'],
    biomarkers: ['Serum Uric Acid Level (> 6.8 mg/dL indicates supersaturation)', 'Synovial Fluid Aspiration (polarizing microscopy: needle-shaped negatively birefringent urate crystals)', 'Renal Function (Creatinine)'],
    diet: 'Avoid purine-dense foods: organ meats, shellfish, red meat, high-fructose corn syrup, and beer. Encourage low-fat dairy and tart cherry extracts which promote urinary uric acid excretion.',
    lifestyle: 'Drink at least 2.5-3 liters of water daily to facilitate renal urate clearance; gradual weight loss (avoid crash fasting which causes acute urate spikes).',
    medicalCare: 'Acute flare management with colchicine, NSAIDs, or corticosteroids; long-term urate-lowering therapy (allopurinol, febuxostat) targeting serum uric acid < 6.0 mg/dL.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'osteoporosis',
    name: 'Osteoporosis & Low Bone Mineral Density',
    category: 'Rheumatology',
    overview: 'A systemic skeletal disease characterized by low bone mass and microarchitectural deterioration of bone tissue, resulting in heightened bone fragility and susceptibility to fractures.',
    symptoms: ['Asymptomatic until a fragility fracture occurs ("silent thief")', 'Loss of height over time (> 1.5 inches)', 'Stooped or hunched posture (kyphosis or dowager\'s hump)', 'Sudden back pain (vertebral compression fracture)'],
    biomarkers: ['Dual-Energy X-Ray Absorptiometry (DEXA Scan - T-score <= -2.5 defines osteoporosis)', 'Serum 25-Hydroxyvitamin D', 'Serum Calcium & Phosphorus', 'FRAX 10-Year Fracture Risk Assessment'],
    diet: 'Adequate daily dietary calcium (1,000-1,200 mg/day from dairy, fortified plant milk, sardines, greens) and Vitamin D (800-2,000 IU/day). Moderate protein intake and avoid excessive sodium.',
    lifestyle: 'Weight-bearing exercises (walking, hiking, stair climbing) and balance training (tai chi) to build bone density and prevent falls; install home safety grab bars.',
    medicalCare: 'Antiresorptive therapy (bisphosphonates: alendronate, zoledronic acid; denosumab) or bone anabolic agents (teriparatide) under clinical supervision; fall risk reduction.',
    doctorSpecialty: 'General Medicine'
  },

  // DERMATOLOGY
  {
    id: 'eczema',
    name: 'Atopic Dermatitis (Eczema)',
    category: 'Dermatology',
    overview: 'A chronic relapsing inflammatory skin disease characterized by epidermal skin barrier disruption, immune dysregulation, and intense pruritus.',
    symptoms: ['Intense, agonizing itching (pruritus), often worse at night', 'Dry, red, cracked, or scaly patches (flexural areas: inner elbows, behind knees)', 'Lichenification (thickened leathery skin from scratching)', 'Small oozing blisters when inflamed'],
    biomarkers: ['Clinical Dermatological Assessment', 'Serum Total IgE Levels', 'Patch Allergy Testing (to identify contact sensitizers)'],
    diet: 'Identify and eliminate verified food allergens (eggs, dairy, soy, nuts) only under allergist guidance; stay well-hydrated to support skin hydration.',
    lifestyle: 'Short, lukewarm showers (5-10 minutes); apply thick ceramide-based emollient immediately within 3 minutes of bathing ("soak and seal"); wear soft 100% cotton clothing; keep fingernails short.',
    medicalCare: 'Topical corticosteroids or topical calcineurin inhibitors (tacrolimus) for active flares; biologic therapies (dupilumab) or oral JAK inhibitors for moderate-to-severe eczema under dermatologist care.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'psoriasis',
    name: 'Psoriasis & Psoriatic Disease',
    category: 'Dermatology',
    overview: 'A chronic autoimmune dermatological condition driven by T-cell mediated hyperproliferation of keratinocytes, resulting in characteristic thickened erythematous plaques.',
    symptoms: ['Raised, red patches of skin covered with silvery-white scales (plaque psoriasis)', 'Commonly on elbows, knees, scalp, and lower back', 'Pitted or discolored fingernails', 'Joint stiffness and pain (psoriatic arthritis in 30% of patients)'],
    biomarkers: ['Clinical Assessment by Dermatologist', 'Skin Biopsy (if diagnostic doubt)', 'Inflammatory Markers (CRP/ESR) & Rheumatoid Factor (typically negative)'],
    diet: 'Anti-inflammatory dietary approach; reduce alcohol intake which worsens psoriasis flares; weight management significantly improves treatment responsiveness.',
    lifestyle: 'Daily skin moisturizing; gentle sun exposure in moderation (UVB rays slow skin cell turnover); stress reduction practices; avoid skin injury/abrasion (Koebner phenomenon).',
    medicalCare: 'Topical therapies (corticosteroids, calcipotriol Vitamin D analogues, tazarotene); phototherapy (narrowband UVB); targeted systemic biologics (IL-17, IL-23, TNF inhibitors) for severe disease.',
    doctorSpecialty: 'General Medicine'
  },

  // INFECTIOUS DISEASES
  {
    id: 'dengue',
    name: 'Dengue Fever & Arboviral Illness',
    category: 'Infectious',
    overview: 'A mosquito-borne acute viral infection caused by the Dengue virus (DENV-1 through 4) transmitted by female Aedes mosquitoes, causing sudden high fever and body aches.',
    symptoms: ['Sudden high-grade fever (104°F / 40°C)', 'Severe headache and pain behind the eyes (retro-orbital pain)', 'Severe joint and muscle pains ("breakbone fever")', 'Transient measles-like rash', 'Mild gum or nose bleeding'],
    biomarkers: ['Dengue NS1 Antigen Test (positive days 1-5 of illness)', 'Dengue IgM & IgG Antibodies (positive from day 5 onwards)', 'Daily CBC Monitoring (Platelet Count & Hematocrit)'],
    diet: 'Abundant oral fluid intake: oral rehydration salts (ORS), coconut water, fresh fruit juices, and broths to prevent hemoconcentration and dehydration.',
    lifestyle: 'Complete bed rest; use mosquito nets and DEET insect repellents to prevent transmission to others; eliminate stagnant water containers around homes.',
    medicalCare: 'Close outpatient or inpatient medical monitoring; paracetamol for fever; STRICTLY AVOID aspirin, ibuprofen, or other NSAIDs due to platelet inhibition and severe hemorrhage risk; IV fluids if warning signs appear.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'malaria',
    name: 'Malaria (Plasmodium Parasitemia)',
    category: 'Infectious',
    overview: 'A protozoan parasitic infection transmitted through the bite of infected female Anopheles mosquitoes, invading hepatic cells and subsequently destroying erythrocytes.',
    symptoms: ['Paroxysms of high fever preceded by violent chills and rigors', 'Drenching sweats as fever drops', 'Severe headache, nausea, and vomiting', 'General body weakness and mild jaundice'],
    biomarkers: ['Peripheral Blood Smear (Thick and Thin Blood Smears with Giemsa stain - gold standard)', 'Malaria Rapid Diagnostic Test (RDT - Pf/Pv Antigen)', 'Complete Blood Count (anemia, thrombocytopenia)'],
    diet: 'Small, easily digestible high-energy meals; oral rehydration solutions to replace fluids lost from fever and diaphoresis.',
    lifestyle: 'Vector protection: sleep under insecticide-treated bed nets (ITNs), wear long-sleeved clothing during evening mosquito feeding hours, take prophylactic medications when traveling to endemic zones.',
    medicalCare: 'Prompt species-specific antimalarial therapy: Artemisinin-based Combination Therapies (ACT: artemether-lumefantrine) for P. falciparum; chloroquine plus primaquine for radical cure of P. vivax.',
    doctorSpecialty: 'General Medicine'
  },
  {
    id: 'typhoid',
    name: 'Enteric Fever (Typhoid & Paratyphoid)',
    category: 'Infectious',
    overview: 'A systemic bacterial infection caused by Salmonella enterica serovar Typhi or Paratyphi, transmitted through the fecal-oral route via contaminated food or drinking water.',
    symptoms: ['Step-ladder pattern high fever rising gradually over days', 'Abdominal pain, distension, and constipation or pea-soup diarrhea', 'Relative bradycardia (Faget sign: slow pulse despite high fever)', 'Rose spots (faint pink macules on trunk)', 'Extreme lethargy'],
    biomarkers: ['Blood Culture (gold standard in week 1)', 'Widal Test / Typhidot Serology (supporting evidence)', 'Stool and Urine Cultures (weeks 2-3)', 'CBC (leukopenia with relative lymphocytosis)'],
    diet: 'Bland, soft, easily digestible diet (congee, boiled potatoes, strained soups); strictly avoid raw street foods, unpasteurized dairy, and unpeeled fruits.',
    lifestyle: 'Strict hand hygiene with soap and water after using restroom and before handling food; drink only boiled or certified bottled water; maintain personal food safety.',
    medicalCare: 'Appropriate culture-guided antimicrobial therapy (azithromycin, ceftriaxone, or fluoroquinolones); seek urgent hospitalization if severe abdominal pain or bleeding occurs (intestinal perforation risk).',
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

function ReportImagePreview({ reportId, name, onZoom }: { reportId: number; name: string; onZoom: (url: string, title: string) => void }) {
  const [src, setSrc] = useState<string>('');
  useEffect(() => {
    let active = true;
    let objUrl = '';
    fetch(base + '/reports/' + reportId + '/download?inline=1', {
      headers: { Authorization: 'Bearer ' + auth }
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob && active) {
          objUrl = URL.createObjectURL(blob);
          setSrc(objUrl);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [reportId]);

  if (!src) return null;
  return (
    <div className="report-thumb-wrap" onClick={() => onZoom(src, name)} title="Click to view full report image">
      <img src={src} alt={name} className="report-thumb" />
      <span className="report-thumb-hint">
        <Eye size={13} /> View full image
      </span>
    </div>
  );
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
  const [zoomedImage, setZoomedImage] = useState<{ url: string; title: string } | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string>('');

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
                {['All', 'Cardiology', 'Endocrinology', 'Hematology', 'Gastroenterology', 'Pulmonology', 'Nephrology', 'Neurology', 'Rheumatology', 'Dermatology', 'Infectious'].map((cat) => (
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
              <p className="muted">Upload a PDF or lab report image (PNG, JPG, WEBP, BMP, GIF), up to 10 MB. Text is automatically extracted via AI Vision &amp; OCR.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const form = e.currentTarget;
                  action(async () => {
                    await api('/reports', { method: 'POST', body: f });
                    form.reset();
                    setSelectedFile(null);
                    if (uploadPreviewUrl) {
                      URL.revokeObjectURL(uploadPreviewUrl);
                      setUploadPreviewUrl('');
                    }
                  }, 'Report uploaded and processed');
                }}
              >
                <label className="upload">
                  {selectedFile?.type.startsWith('image/') ? <ImageIcon /> : <Upload />}
                  <div style={{ flex: 1 }}>
                    <input
                      type="file"
                      name="file"
                      accept="application/pdf,image/png,image/jpeg,image/webp,image/bmp,image/gif"
                      required
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setSelectedFile(file);
                        if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
                        if (file && file.type.startsWith('image/')) {
                          setUploadPreviewUrl(URL.createObjectURL(file));
                        } else {
                          setUploadPreviewUrl('');
                        }
                      }}
                    />
                    <small style={{ marginTop: 4 }}>
                      {selectedFile
                        ? `Selected: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`
                        : 'Supports PDF documents and clear photos/screenshots of blood tests or lab reports'}
                    </small>
                  </div>
                </label>
                {uploadPreviewUrl && (
                  <div className="upload-preview-box">
                    <img src={uploadPreviewUrl} alt="Selected report preview" className="upload-preview-img" />
                  </div>
                )}
                <button className="primary" disabled={busy}>
                  {busy ? 'Extracting text & uploading…' : 'Upload Report'}
                </button>
              </form>
            </section>

            <section className="panel">
              <h2>Your reports</h2>
              {reports.length === 0 && <p className="muted">No reports uploaded.</p>}
              {reports.map((r) => {
                const isImage = r.kind === 'image' || /\.(png|jpe?g|webp|bmp|gif)$/i.test(r.name);
                return (
                <div className="appointment" key={r.id}>
                  <div className="slot">
                    <div>
                      <div className="flex items-center gap-2">
                        <strong>{r.name}</strong>
                        <span className={`tag ${isImage ? 'tag-image' : ''}`}>{isImage ? 'IMAGE' : 'PDF'}</span>
                      </div>
                      <small>{date(r.created)}</small>
                    </div>
                    {isImage ? <ImageIcon className="text-teal-700" /> : <FileText />}
                  </div>
                  <div className="report-card-body">
                    {isImage && <ReportImagePreview reportId={r.id} name={r.name} onZoom={(url, title) => setZoomedImage({ url, title })} />}
                    <p className="muted" style={{ flex: 1 }}>{r.preview}</p>
                  </div>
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
                );
              })}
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

      {zoomedImage && (
        <div className="modal-overlay" role="presentation" onClick={() => setZoomedImage(null)}>
          <section className="modal modal-image" role="dialog" aria-modal="true" aria-label={zoomedImage.title} onClick={(e) => e.stopPropagation()}>
            <div className="slot" style={{ paddingTop: 0 }}>
              <strong>{zoomedImage.title}</strong>
              <button className="outline" onClick={() => setZoomedImage(null)} aria-label="Close image preview">
                <X size={16} /> Close
              </button>
            </div>
            <img src={zoomedImage.url} alt={zoomedImage.title} className="modal-zoom-img" />
          </section>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
