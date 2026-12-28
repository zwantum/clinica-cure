import { HrContactRecord, JobOpeningRecord } from '@/app/admin/types'

export function slugifyJobTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const SEED_CAREER_DEPARTMENTS: string[] = [
  'Nursing & Critical Care',
  'Emergency & Inpatient Care',
  'Surgery & Anaesthesia',
  'Diagnostics & Pathology',
  'Hospital Administration',
  'Pharmacy',
  'Physiotherapy & Rehab',
  'Medical Consultants',
]

export const SEED_HR_CONTACTS: HrContactRecord[] = [
  {
    id: 'hr-001',
    name: 'Priya Sharma',
    designation: 'HR & Talent Acquisition • Clinica Cure Hospital',
    email: 'clinicacure2022@gmail.com',
    phone: '+91 92633 97076',
    photo_url:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
  },
]

export const SEED_JOB_OPENINGS: JobOpeningRecord[] = [
  {
    id: 'job-001',
    slug: 'icu-staff-nurse-critical-care',
    title: 'ICU Staff Nurse (Critical Care)',
    department: 'Nursing & Critical Care',
    employment_type: 'Full-Time',
    work_mode: 'On-Site',
    experience: '2–5 Years',
    location: 'Bariatu, Ranchi',
    salary_range: '₹22,000 – ₹32,000 / month',
    qualification: 'B.Sc. Nursing / GNM (Registered with JNC)',
    summary:
      'Deliver round-the-clock bedside nursing care in our 24x7 Intensive Care Unit, monitoring vitals, ventilator support, and post-operative recovery protocols.',
    responsibilities: [
      'Monitor critically ill patients, arterial lines, and multipara vitals',
      'Assist intensivists during emergency intubation, central line placement, and resuscitation',
      'Administer IV medications, infusions, and blood products per clinical protocol',
      'Maintain accurate ICU nursing charts and handover documentation across shifts',
    ],
    requirements: [
      'B.Sc. Nursing or GNM diploma with valid Jharkhand Nursing Council registration',
      'Minimum 2 years of hands-on ICU / HDU / Emergency experience',
      'Familiarity with ventilator care, syringe pumps, and BLS/ACLS protocols',
    ],
    hr_contact_id: 'hr-001',
    is_active: true,
    posted_at: '2026-12-20',
  },
  {
    id: 'job-002',
    slug: 'resident-medical-officer-rmo',
    title: 'Resident Medical Officer (RMO)',
    department: 'Emergency & Inpatient Care',
    employment_type: 'Full-Time',
    work_mode: 'On-Site',
    experience: '1–4 Years',
    location: 'Bariatu, Ranchi',
    salary_range: '₹55,000 – ₹75,000 / month',
    qualification: 'MBBS (Valid NMC / State Medical Council Registration)',
    summary:
      'Manage inpatient ward rounds, emergency triage stabilization, and coordinate clinical orders with senior consultants across departments.',
    responsibilities: [
      'Perform initial clinical assessment and triage in 24x7 Emergency & Casualty',
      'Conduct daily ward rounds and update patient progress notes',
      'Coordinate diagnostic investigations and specialist referrals promptly',
      'Communicate treatment plans clearly with patients and attendant families',
    ],
    requirements: [
      'MBBS degree with permanent registration from NMC / State Medical Council',
      '1+ year post-internship clinical experience in a multi-speciality hospital',
      'Strong emergency triage and basic procedural skills',
    ],
    hr_contact_id: 'hr-001',
    is_active: true,
    posted_at: '2026-12-22',
  },
  {
    id: 'job-003',
    slug: 'ot-technician-modular-operation-theatre',
    title: 'OT Technician (Modular Operation Theatre)',
    department: 'Surgery & Anaesthesia',
    employment_type: 'Full-Time',
    work_mode: 'On-Site',
    experience: '2–6 Years',
    location: 'Bariatu, Ranchi',
    salary_range: '₹18,000 – ₹28,000 / month',
    qualification: 'Diploma / B.Sc. in Operation Theatre Technology',
    summary:
      'Support laparoscopic, orthopaedic, neurosurgical, and general surgical procedures by preparing sterile modular OTs, laparoscopic towers, and anaesthesia workstations.',
    responsibilities: [
      'Prepare surgical instruments, C-Arm, laparoscopic equipment, and sterile drapes',
      'Assist surgeons and anaesthetists during elective and emergency surgeries',
      'Ensure strict CSSD sterilization, infection control, and OT checklist compliance',
      'Maintain inventory of surgical consumables and equipment readiness',
    ],
    requirements: [
      'Recognized Diploma or Bachelor degree in OT Technology',
      '2+ years of experience in laparoscopic and orthopaedic modular OTs',
      'Ability to work rotational shifts and emergency on-call duties',
    ],
    hr_contact_id: 'hr-001',
    is_active: true,
    posted_at: '2026-12-24',
  },
  {
    id: 'job-004',
    slug: 'medical-laboratory-technician',
    title: 'Medical Laboratory Technician',
    department: 'Diagnostics & Pathology',
    employment_type: 'Full-Time',
    work_mode: 'On-Site',
    experience: '1–3 Years',
    location: 'Bariatu, Ranchi',
    salary_range: '₹16,000 – ₹24,000 / month',
    qualification: 'DMLT / BMLT',
    summary:
      'Perform phlebotomy, sample processing, haematology, biochemistry, and microbiology testing with rapid turnaround times for OPD and IPD patients.',
    responsibilities: [
      'Collect venous and capillary blood samples safely with proper labelling',
      'Operate automated biochemistry and haematology analyzers with daily QC checks',
      'Prepare and verify diagnostic reports for pathologist sign-off',
      'Maintain laboratory biosafety and sample traceability standards',
    ],
    requirements: [
      'DMLT or BMLT from a recognized paramedical institute',
      '1+ year of clinical pathology lab experience',
      'Proficiency in LIS reporting software and quality control logs',
    ],
    hr_contact_id: 'hr-001',
    is_active: true,
    posted_at: '2026-12-25',
  },
  {
    id: 'job-005',
    slug: 'front-desk-patient-care-executive',
    title: 'Front Desk & Patient Care Executive',
    department: 'Hospital Administration',
    employment_type: 'Full-Time',
    work_mode: 'On-Site',
    experience: '1–3 Years',
    location: 'Bariatu, Ranchi',
    salary_range: '₹15,000 – ₹22,000 / month',
    qualification: 'Graduate (Healthcare / Hospitality preferred)',
    summary:
      'Welcome patients at the OPD reception desk, manage appointment scheduling, guide families through billing/TPA desks, and ensure a compassionate patient experience.',
    responsibilities: [
      'Handle OPD registrations, token scheduling, and specialist queue coordination',
      'Assist patients with insurance/TPA documentation and discharge desk queries',
      'Answer inbound reception calls and coordinate patient feedback',
      'Maintain polite, empathetic communication in Hindi and English',
    ],
    requirements: [
      'Bachelor degree in any discipline (hospitality or healthcare management is a plus)',
      '1+ year of front-office experience in a hospital or clinic',
      'Good computer literacy and strong interpersonal communication skills',
    ],
    hr_contact_id: 'hr-001',
    is_active: true,
    posted_at: '2026-12-26',
  },
]
