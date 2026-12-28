-- ============================================================
-- CLINICA CURE HOSPITAL — COMPLETE INCREMENTAL SQL MIGRATION
-- Safe / Idempotent: Run this in your Supabase SQL Editor
-- Includes:
--   1. Doctors table updates (Draft, Trash, Leave, Schedule, Profile fields)
--   2. Appointments table updates (Stable booking_ref, doctor/dept names)
--   3. Careers & Recruitment tables (Departments, HR Contacts, Jobs with Slugs, Applications)
-- ============================================================

-- 1. DOCTORS TABLE UPDATES (Draft, Trash, Leave & Dynamic Profile Fields)
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS is_on_leave BOOLEAN DEFAULT FALSE;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS is_trashed BOOLEAN DEFAULT FALSE;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS gender TEXT DEFAULT 'Male';
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS department_name TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS department_slug TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS departments TEXT[] DEFAULT '{}';
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS seniority_badge TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS experience_years TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS procedures_count TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS expertise_highlight TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS care_approach TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS short_bio TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS quote TEXT;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS specializations TEXT[] DEFAULT '{}';
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS expertise JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS metric_badges JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS schedule_sessions JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS cta_banner JSONB;

CREATE INDEX IF NOT EXISTS idx_doctors_visibility
  ON public.doctors (is_active, is_trashed, sort_order);

-- Update RLS policy so Draft and Trashed doctors are never exposed publicly
DROP POLICY IF EXISTS "Public can view active doctors" ON public.doctors;
CREATE POLICY "Public can view active doctors"
  ON public.doctors FOR SELECT
  USING (is_active = TRUE AND COALESCE(is_trashed, FALSE) = FALSE);

-- 2. APPOINTMENTS TABLE UPDATES (Stable Booking Reference)
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS booking_ref TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS doctor_name TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS department_name TEXT;

CREATE INDEX IF NOT EXISTS idx_appointments_booking_ref
  ON public.appointments (booking_ref);

-- 3. CAREERS & RECRUITMENT TABLES
CREATE TABLE IF NOT EXISTS public.career_departments (
  id TEXT PRIMARY KEY DEFAULT ('dept-' || extract(epoch from now())::bigint::text),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.career_hr_contacts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT 'HR & Talent Acquisition • Clinica Cure Hospital',
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.job_openings (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  employment_type TEXT NOT NULL DEFAULT 'Full-Time',
  work_mode TEXT NOT NULL DEFAULT 'On-Site',
  experience TEXT NOT NULL DEFAULT '1–3 Years',
  location TEXT NOT NULL DEFAULT 'Bariatu, Ranchi',
  salary_range TEXT DEFAULT '',
  qualification TEXT NOT NULL DEFAULT 'Relevant Degree / Diploma',
  summary TEXT NOT NULL DEFAULT '',
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  hr_contact_id TEXT REFERENCES public.career_hr_contacts(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  posted_at TEXT NOT NULL DEFAULT to_char(now(), 'YYYY-MM-DD'),
  closing_date TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.job_applications (
  id TEXT PRIMARY KEY,
  reference_no TEXT NOT NULL UNIQUE,
  job_id TEXT REFERENCES public.job_openings(id) ON DELETE SET NULL,
  job_title TEXT NOT NULL,
  department TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  qualification TEXT NOT NULL DEFAULT 'Not specified',
  experience_years TEXT NOT NULL DEFAULT 'Fresher / <1 Year',
  current_organization TEXT DEFAULT '',
  resume_url TEXT DEFAULT '',
  cover_note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'shortlisted', 'interview', 'hired', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_job_openings_slug ON public.job_openings (slug);
CREATE INDEX IF NOT EXISTS idx_job_openings_active ON public.job_openings (is_active, posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_applications_status ON public.job_applications (status, created_at DESC);

ALTER TABLE public.career_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_hr_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read career_departments" ON public.career_departments;
CREATE POLICY "Public can read career_departments"
  ON public.career_departments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public can read career_hr_contacts" ON public.career_hr_contacts;
CREATE POLICY "Public can read career_hr_contacts"
  ON public.career_hr_contacts FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public can read active job_openings" ON public.job_openings;
CREATE POLICY "Public can read active job_openings"
  ON public.job_openings FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Public can submit job_applications" ON public.job_applications;
CREATE POLICY "Public can submit job_applications"
  ON public.job_applications FOR INSERT
  WITH CHECK (true);

-- Seed initial Career Departments
INSERT INTO public.career_departments (id, name) VALUES
  ('dept-nursing', 'Nursing & Critical Care'),
  ('dept-emergency', 'Emergency & Inpatient Care'),
  ('dept-surgery', 'Surgery & Anaesthesia'),
  ('dept-diagnostics', 'Diagnostics & Pathology'),
  ('dept-admin', 'Hospital Administration'),
  ('dept-pharmacy', 'Pharmacy'),
  ('dept-physio', 'Physiotherapy & Rehab'),
  ('dept-consultants', 'Medical Consultants')
ON CONFLICT (name) DO NOTHING;

-- Seed initial HR Contact
INSERT INTO public.career_hr_contacts (id, name, designation, email, phone, photo_url) VALUES
  (
    'hr-001',
    'Priya Sharma',
    'HR & Talent Acquisition • Clinica Cure Hospital',
    'clinicacure2022@gmail.com',
    '+91 92633 97076',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80'
  )
ON CONFLICT (id) DO NOTHING;

-- Seed initial Job Openings (with SEO slugs)
INSERT INTO public.job_openings (
  id, slug, title, department, employment_type, work_mode, experience, location,
  salary_range, qualification, summary, responsibilities, requirements, hr_contact_id, is_active, posted_at
) VALUES
  (
    'job-001',
    'icu-staff-nurse-critical-care',
    'ICU Staff Nurse (Critical Care)',
    'Nursing & Critical Care',
    'Full-Time',
    'On-Site',
    '2–5 Years',
    'Bariatu, Ranchi',
    '₹22,000 – ₹32,000 / month',
    'B.Sc. Nursing / GNM (Registered with JNC)',
    'Deliver round-the-clock bedside nursing care in our 24x7 Intensive Care Unit, monitoring vitals, ventilator support, and post-operative recovery protocols.',
    '["Monitor critically ill patients, arterial lines, and multipara vitals", "Assist intensivists during emergency intubation, central line placement, and resuscitation", "Administer IV medications, infusions, and blood products per clinical protocol", "Maintain accurate ICU nursing charts and handover documentation across shifts"]'::jsonb,
    '["B.Sc. Nursing or GNM diploma with valid Jharkhand Nursing Council registration", "Minimum 2 years of hands-on ICU / HDU / Emergency experience", "Familiarity with ventilator care, syringe pumps, and BLS/ACLS protocols"]'::jsonb,
    'hr-001',
    true,
    '2026-12-20'
  ),
  (
    'job-002',
    'resident-medical-officer-rmo',
    'Resident Medical Officer (RMO)',
    'Emergency & Inpatient Care',
    'Full-Time',
    'On-Site',
    '1–4 Years',
    'Bariatu, Ranchi',
    '₹55,000 – ₹75,000 / month',
    'MBBS (Valid NMC / State Medical Council Registration)',
    'Manage inpatient ward rounds, emergency triage stabilization, and coordinate clinical orders with senior consultants across departments.',
    '["Perform initial clinical assessment and triage in 24x7 Emergency & Casualty", "Conduct daily ward rounds and update patient progress notes", "Coordinate diagnostic investigations and specialist referrals promptly", "Communicate treatment plans clearly with patients and attendant families"]'::jsonb,
    '["MBBS degree with permanent registration from NMC / State Medical Council", "1+ year post-internship clinical experience in a multi-speciality hospital", "Strong emergency triage and basic procedural skills"]'::jsonb,
    'hr-001',
    true,
    '2026-12-22'
  ),
  (
    'job-003',
    'ot-technician-modular-operation-theatre',
    'OT Technician (Modular Operation Theatre)',
    'Surgery & Anaesthesia',
    'Full-Time',
    'On-Site',
    '2–6 Years',
    'Bariatu, Ranchi',
    '₹18,000 – ₹28,000 / month',
    'Diploma / B.Sc. in Operation Theatre Technology',
    'Support laparoscopic, orthopaedic, neurosurgical, and general surgical procedures by preparing sterile modular OTs, laparoscopic towers, and anaesthesia workstations.',
    '["Prepare surgical instruments, C-Arm, laparoscopic equipment, and sterile drapes", "Assist surgeons and anaesthetists during elective and emergency surgeries", "Ensure strict CSSD sterilization, infection control, and OT checklist compliance", "Maintain inventory of surgical consumables and equipment readiness"]'::jsonb,
    '["Recognized Diploma or Bachelor degree in OT Technology", "2+ years of experience in laparoscopic and orthopaedic modular OTs", "Ability to work rotational shifts and emergency on-call duties"]'::jsonb,
    'hr-001',
    true,
    '2026-12-24'
  ),
  (
    'job-004',
    'medical-laboratory-technician',
    'Medical Laboratory Technician',
    'Diagnostics & Pathology',
    'Full-Time',
    'On-Site',
    '1–3 Years',
    'Bariatu, Ranchi',
    '₹16,000 – ₹24,000 / month',
    'DMLT / BMLT',
    'Perform phlebotomy, sample processing, haematology, biochemistry, and microbiology testing with rapid turnaround times for OPD and IPD patients.',
    '["Collect venous and capillary blood samples safely with proper labelling", "Operate automated biochemistry and haematology analyzers with daily QC checks", "Prepare and verify diagnostic reports for pathologist sign-off", "Maintain laboratory biosafety and sample traceability standards"]'::jsonb,
    '["DMLT or BMLT from a recognized paramedical institute", "1+ year of clinical pathology lab experience", "Proficiency in LIS reporting software and quality control logs"]'::jsonb,
    'hr-001',
    true,
    '2026-12-25'
  ),
  (
    'job-005',
    'front-desk-opd-coordinator',
    'Front Desk & OPD Coordinator',
    'Hospital Administration',
    'Full-Time',
    'On-Site',
    '1–3 Years',
    'Bariatu, Ranchi',
    '₹14,000 – ₹20,000 / month',
    'Graduate in any discipline (Hospital Management preferred)',
    'Serve as the first point of contact for patients and families at our OPD reception, managing appointments, registration, and consultation queues with empathy.',
    '["Greet patients warmly and assist with OPD registration and billing", "Coordinate online appointment confirmations and doctor slot schedules", "Handle patient helpline calls and guide visitors to departments", "Maintain accurate daily OPD register and feedback logs"]'::jsonb,
    '["Bachelor degree with fluent communication in Hindi and English", "1+ year experience in hospital reception or patient relations", "Proficiency in MS Office and hospital management software"]'::jsonb,
    'hr-001',
    true,
    '2026-12-26'
  )
ON CONFLICT (id) DO NOTHING;
