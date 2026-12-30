import { DoctorRecord } from '../types'
import { SEED_DOCTORS } from '@/config/constants'
import { safeSetItem, safeGetItem } from '../lib/safeStorage'

// Map existing 35 specialists into DoctorRecord format
const INITIAL_DOCTORS: DoctorRecord[] = SEED_DOCTORS.map((doc: any, idx: number) => {
  const deptSlug = doc.departments?.[0] || 'general-medicine'
  const deptName = deptSlug.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())

  // Default expertise based on doctor specializations or fallbacks
  const defaultExpertise = (doc.specializations && doc.specializations.length > 0)
    ? doc.specializations.slice(0, 6).map((spec: string) => ({
        title: spec,
        description: `Comprehensive diagnostic interpretation, patient counseling and advanced ${spec.toLowerCase()} protocol.`,
      }))
    : [
        { title: 'Clinical Diagnosis', description: 'Comprehensive patient assessment and clinical diagnostic evaluation.' },
        { title: 'Specialist Consultation', description: 'Evidence-based therapeutic planning and ongoing disease management.' },
        { title: 'Advanced Procedural Care', description: 'Modern medical and surgical interventions with minimal downtime.' },
        { title: 'Preventive Follow-up', description: 'Long-term health monitoring and preventive counseling.' },
      ]

  return {
    id: `doc-${idx + 1}`,
    name: doc.name,
    slug: doc.slug,
    designation: doc.designation,
    department_name: deptName,
    department_slug: deptSlug,
    seniority_badge: 'Senior Consultant',
    experience_years: doc.experience?.includes('Year') ? doc.experience : '10+ Years',
    procedures_count: '5,000+',
    expertise_highlight: 'Advanced Clinical Expertise',
    care_approach: 'Patient-Centric Approach',
    metric_badges: [
      { title: doc.experience?.includes('Year') ? doc.experience : '10+ Years', subtitle: 'Years of Experience' },
      { title: '5,000+', subtitle: 'Procedures Done' },
      { title: 'Advanced Clinical Expertise', subtitle: 'Clinical Focus' },
      { title: 'Patient-Centric Approach', subtitle: 'Care Philosophy' },
    ],
    consultation_fee: 600,
    gender: doc.gender || 'Male',
    profile_image: doc.profile_image || (doc.gender === 'Female' ? '/images/doctors/doctor-female.svg' : '/images/doctors/doctor-male.svg'),
    is_active: doc.is_active ?? true,
    is_on_leave: doc.is_on_leave ?? false,
    qualifications: doc.qualifications || ['MBBS', 'MD'],
    short_title: doc.short_title || 'Consultant Specialist',
    short_bio: `${doc.name} is a dedicated ${doc.designation} at Clinica Cure Hospital, Ranchi. Known for clinical precision, patient-first care, and commitment to delivering the highest quality medical outcomes.`,
    bio: `${doc.name} brings high clinical precision, advanced procedural acumen, and a compassionate bedside approach to patient care at Clinica Cure Hospital, Bariatu, Ranchi. Holding qualifications in ${(doc.qualifications || ['MBBS', 'MD']).join(', ')}, ${doc.name} works closely with multidisciplinary teams to ensure timely and accurate diagnosis and care.`,
    quote: '“Accurate diagnosis is the first step towards the right treatment. My focus is to provide precise, patient-centered care with compassion and clarity.”',
    expertise: defaultExpertise,
    schedule_sessions: [
      { day: 'Monday – Friday', timings: '10:00 AM – 4:00 PM', type: 'Regular OPD Consultation', status: 'Available' },
      { day: 'Saturday', timings: '10:00 AM – 2:00 PM', type: 'Specialist & Review Clinic', status: 'Available' },
      { day: 'Sunday', timings: 'Not Available', type: '—', status: 'Unavailable' },
    ],
    faqs: [
      {
        question: `Do I need a prior appointment to consult ${doc.name}?`,
        answer: `While prior online or telephone booking is recommended to avoid waiting queues, walk-in consultations are also accommodated based on day-of OPD slot availability.`,
        sort_order: 1,
        is_published: true,
      },
      {
        question: 'What medical documents should I bring?',
        answer: 'Please carry your government ID, previous prescription slips, current medication lists, and past diagnostic reports (scans, blood tests, or discharge summaries).',
        sort_order: 2,
        is_published: true,
      },
      {
        question: 'Can I get a second opinion on a medical report?',
        answer: `Yes. ${doc.name} routinely provides objective, evidence-based second opinions for complex planned surgical, diagnostic, and medical treatments.`,
        sort_order: 3,
        is_published: true,
      },
      {
        question: 'What are the consultation timings and fees?',
        answer: 'Consultation fee is ₹600. Consultations are conducted during designated OPD shift hours at the Behind Vishal Mega Mart, Gandhi Vihar, Kiran Enclave, Bariatu, Ranchi – 834009 (Jharkhand) campus.',
        sort_order: 4,
        is_published: true,
      },
    ],
    cta_banner: {
      eyebrow: 'Clinica Cure Hospital',
      title: `Need a ${deptName} Consultation?`,
      description: `Book an appointment with ${doc.name} and get accurate, expert clinical care.`,
      button_text: 'Book Appointment',
      button_url: '#book-appointment',
      image: '',
      features: ['Advanced Technology', 'Expert Diagnosis', 'Patient-Centric Care'],
    },
  }
})

let doctorsStore: DoctorRecord[] = [...INITIAL_DOCTORS]

function syncStoreFromStorage(): DoctorRecord[] {
  const cached = safeGetItem('clinicacure_admin_doctors')
  if (cached) {
    try {
      const parsed = JSON.parse(cached)
      if (Array.isArray(parsed) && parsed.length > 0) {
        doctorsStore = parsed
      }
    } catch {
      // fallback to in-memory store
    }
  }
  return doctorsStore
}

export async function fetchDoctors(): Promise<DoctorRecord[]> {
  let baseList = syncStoreFromStorage()

  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/doctors?includeAll=1', { cache: 'no-store' })
      if (res.ok) {
        const json = await res.json()
        if (Array.isArray(json?.data) && json.data.length > 0) {
          const map = new Map<string, DoctorRecord>()
          INITIAL_DOCTORS.forEach((d) => map.set(d.slug, d))
          baseList.forEach((d) => map.set(d.slug, d))
          json.data.forEach((dbDoc: any) => {
            if (!dbDoc?.slug) return
            const existing = map.get(dbDoc.slug)
            // If this item is only a static SEED_DOCTORS fallback (not from Supabase) and we already
            // have an entry in localStorage, do NOT overwrite local edits with static seed defaults.
            if (!dbDoc._fromDb && existing) {
              return
            }
            const isPlaceholder = (url?: string) =>
              !url ||
              url.includes('/images/doctors/doctor-male.svg') ||
              url.includes('/images/doctors/doctor-female.svg') ||
              url.includes('/images/doctors/doctor-placeholder.svg')
            const resolvedImage =
              dbDoc.profile_image && (!isPlaceholder(dbDoc.profile_image) || isPlaceholder(existing?.profile_image))
                ? dbDoc.profile_image
                : existing?.profile_image || dbDoc.profile_image
            map.set(dbDoc.slug, {
              ...(existing || {}),
              ...dbDoc,
              profile_image: resolvedImage,
              id: dbDoc.id || existing?.id || `doc-${dbDoc.slug}`,
              qualifications:
                Array.isArray(dbDoc.qualifications) && dbDoc.qualifications.length > 0
                  ? dbDoc.qualifications
                  : existing?.qualifications || [],
              schedule_sessions:
                Array.isArray(dbDoc.schedule_sessions) && dbDoc.schedule_sessions.length > 0
                  ? dbDoc.schedule_sessions
                  : existing?.schedule_sessions || [],
              expertise:
                Array.isArray(dbDoc.expertise) && dbDoc.expertise.length > 0
                  ? dbDoc.expertise
                  : existing?.expertise || [],
              metric_badges:
                Array.isArray(dbDoc.metric_badges) && dbDoc.metric_badges.length > 0
                  ? dbDoc.metric_badges
                  : existing?.metric_badges || [],
            } as DoctorRecord)
          })
          doctorsStore = Array.from(map.values())
          safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
          return doctorsStore
        }
      }
    } catch {
      // Fallback to localStorage/in-memory store if API unreachable
    }
  }

  return baseList
}

async function persistPatchToApi(slugs: string[], updates: Partial<DoctorRecord>) {
  if (typeof window === 'undefined' || slugs.length === 0) return
  try {
    const res = await fetch('/api/doctors', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slugs, updates }),
    })
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}))
      console.error('[Doctors Service] PATCH /api/doctors failed:', errBody)
    }
  } catch (err) {
    console.error('[Doctors Service] PATCH /api/doctors error:', err)
  }
}

export async function getDoctorBySlug(slug: string): Promise<DoctorRecord | null> {
  const doctors = await fetchDoctors()
  return doctors.find((d) => d.slug === slug || d.id === slug) || null
}

export async function toggleDoctorLeave(slug: string): Promise<boolean> {
  syncStoreFromStorage()
  let nextLeave = false
  doctorsStore = doctorsStore.map((doc) => {
    if (doc.slug !== slug) return doc
    nextLeave = !doc.is_on_leave
    return { ...doc, is_on_leave: nextLeave }
  })
  safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
  await persistPatchToApi([slug], { is_on_leave: nextLeave })
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('clinicacure_doctor_updated'))
  }
  return true
}

export async function toggleDoctorActive(slug: string): Promise<boolean> {
  syncStoreFromStorage()
  let nextActive = true
  doctorsStore = doctorsStore.map((doc) => {
    if (doc.slug !== slug) return doc
    nextActive = !doc.is_active
    return { ...doc, is_active: nextActive }
  })
  safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
  await persistPatchToApi([slug], { is_active: nextActive })
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('clinicacure_doctor_updated'))
  }
  return true
}

export async function moveDoctorToTrash(slug: string): Promise<boolean> {
  syncStoreFromStorage()
  doctorsStore = doctorsStore.map((doc) =>
    doc.slug === slug ? { ...doc, is_trashed: true, is_active: false } : doc
  )
  safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
  await persistPatchToApi([slug], { is_trashed: true, is_active: false })
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('clinicacure_doctor_updated'))
  }
  return true
}

export async function restoreDoctorFromTrash(slug: string): Promise<boolean> {
  syncStoreFromStorage()
  doctorsStore = doctorsStore.map((doc) =>
    doc.slug === slug ? { ...doc, is_trashed: false } : doc
  )
  safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
  await persistPatchToApi([slug], { is_trashed: false })
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('clinicacure_doctor_updated'))
  }
  return true
}

export async function permanentlyDeleteDoctors(slugs: string[]): Promise<boolean> {
  if (!slugs || slugs.length === 0) return false
  syncStoreFromStorage()
  const targetSet = new Set(slugs)
  doctorsStore = doctorsStore.filter((doc) => !targetSet.has(doc.slug))
  safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
  if (typeof window !== 'undefined') {
    try {
      await fetch('/api/doctors', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slugs }),
      })
    } catch {}
    window.dispatchEvent(new CustomEvent('clinicacure_doctor_updated'))
  }
  return true
}

export async function bulkUpdateDoctors(
  slugs: string[],
  updates: Partial<DoctorRecord>
): Promise<boolean> {
  if (!slugs || slugs.length === 0) return false
  syncStoreFromStorage()
  const targetSet = new Set(slugs)
  doctorsStore = doctorsStore.map((doc) => {
    if (!targetSet.has(doc.slug)) return doc
    const nextDeptSlug = updates.department_slug ?? doc.department_slug
    const nextDepts = updates.department_slug
      ? Array.from(new Set([updates.department_slug, ...(doc.departments || []).filter((d) => d !== doc.department_slug)]))
      : doc.departments
    return {
      ...doc,
      ...updates,
      department_slug: nextDeptSlug,
      departments: nextDepts,
    }
  })
  safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
  await persistPatchToApi(slugs, updates)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('clinicacure_doctor_updated'))
  }
  return true
}

export async function saveDoctor(
  data: Partial<DoctorRecord> & { name: string; slug: string }
): Promise<DoctorRecord> {
  syncStoreFromStorage()
  const existingIdx = doctorsStore.findIndex((d) => d.slug === data.slug)

  const deptSlug = data.department_slug || (existingIdx >= 0 ? doctorsStore[existingIdx].department_slug : 'general-medicine')
  const deptList = (data.departments && data.departments.length > 0)
    ? data.departments
    : (existingIdx >= 0 && doctorsStore[existingIdx].departments?.length)
      ? doctorsStore[existingIdx].departments
      : [deptSlug]

  let savedDoc: DoctorRecord

  if (existingIdx >= 0) {
    savedDoc = {
      ...doctorsStore[existingIdx],
      ...data,
      department_slug: deptSlug,
      departments: deptList,
    }
    doctorsStore[existingIdx] = savedDoc
  } else {
    savedDoc = {
      id: `doc-${Date.now()}`,
      name: data.name,
      slug: data.slug,
      designation: data.designation || 'Consultant Specialist',
      department_name: data.department_name || 'General Medicine',
      department_slug: deptSlug,
      departments: deptList,
      seniority_badge: data.seniority_badge || 'Senior Consultant',
      experience_years: data.experience_years || '10+ Years',
      procedures_count: data.procedures_count || '5,000+',
      expertise_highlight: data.expertise_highlight || 'Specialist Care',
      care_approach: data.care_approach || 'Patient-Centric Approach',
      metric_badges: data.metric_badges || [
        { title: data.experience_years || '10+ Years', subtitle: 'Years of Experience' },
        { title: data.procedures_count || '5,000+', subtitle: 'Procedures Done' },
        { title: data.expertise_highlight || 'Specialist Care', subtitle: 'Clinical Focus' },
        { title: data.care_approach || 'Patient-Centric Approach', subtitle: 'Care Philosophy' },
      ],
      consultation_fee: data.consultation_fee || 600,
      profile_image: data.profile_image || '/images/doctors/doctor-male.svg',
      is_active: data.is_active ?? true,
      is_on_leave: data.is_on_leave ?? false,
      qualifications: data.qualifications || ['MBBS', 'MD'],
      short_title: data.short_title || '',
      short_bio: data.short_bio || '',
      bio: data.bio || '',
      quote: data.quote || '',
      expertise: data.expertise || [],
      schedule_sessions: data.schedule_sessions || [],
      faqs: data.faqs || [],
      cta_banner: data.cta_banner || {
        eyebrow: 'Clinica Cure Hospital',
        title: `Need a ${data.department_name || 'Specialist'} Consultation?`,
        description: `Book an appointment with ${data.name} and get accurate, expert clinical care.`,
        button_text: 'Book Appointment',
        button_url: '#book-appointment',
        image: '',
        features: ['Advanced Technology', 'Expert Diagnosis', 'Patient-Centric Care'],
      },
    }
    doctorsStore = [savedDoc, ...doctorsStore]
  }

  safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(savedDoc),
      })
      if (res.ok) {
        const json = await res.json()
        if (json?.data?.id) {
          savedDoc = { ...savedDoc, ...json.data }
          doctorsStore = doctorsStore.map((d) => (d.slug === savedDoc.slug ? savedDoc : d))
          safeSetItem('clinicacure_admin_doctors', JSON.stringify(doctorsStore))
        }
      }
    } catch {
      // non-fatal offline fallback
    }
    window.dispatchEvent(new CustomEvent('clinicacure_doctor_updated'))
  }

  return savedDoc
}
