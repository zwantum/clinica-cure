import { JobOpeningRecord, JobApplicationRecord, HrContactRecord } from '../types'
import { SEED_JOB_OPENINGS, SEED_CAREER_DEPARTMENTS, SEED_HR_CONTACTS } from '@/config/careers'
import { safeGetItem, safeSetItem } from '../lib/safeStorage'

const JOBS_STORAGE_KEY = 'clinicacure_admin_jobs'
const APPS_STORAGE_KEY = 'clinicacure_admin_job_applications'
const DEPTS_STORAGE_KEY = 'clinicacure_admin_career_departments'
const HRS_STORAGE_KEY = 'clinicacure_admin_career_hrs'

function broadcastCareersUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('clinicacure_careers_updated'))
  }
}

export function getCachedJobs(): JobOpeningRecord[] | null {
  const cached = safeGetItem(JOBS_STORAGE_KEY)
  if (cached) {
    try {
      const parsed = JSON.parse(cached)
      if (Array.isArray(parsed)) return parsed
    } catch {}
  }
  return null
}

export async function fetchJobs(activeOnly = false): Promise<JobOpeningRecord[]> {
  let jobs: JobOpeningRecord[] = [...SEED_JOB_OPENINGS]

  try {
    const res = await fetch(`/api/careers/jobs${activeOnly ? '?activeOnly=true' : ''}`, {
      cache: 'no-store',
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.jobs)) {
        jobs = data.jobs
        if (!activeOnly) {
          safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(jobs))
        }
        return jobs
      }
    }
  } catch {
    // fallback below
  }

  const cached = getCachedJobs()
  if (cached) {
    return activeOnly ? cached.filter((j) => j.is_active) : cached
  }

  return activeOnly ? jobs.filter((j) => j.is_active) : jobs
}

export async function createJob(
  payload: Omit<JobOpeningRecord, 'id' | 'posted_at'>
): Promise<JobOpeningRecord> {
  const fallbackJob: JobOpeningRecord = {
    ...payload,
    id: `job-${Date.now()}`,
    posted_at: new Date().toISOString().split('T')[0],
  }

  try {
    const res = await fetch('/api/careers/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.jobs)) {
        safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(data.jobs))
      }
      broadcastCareersUpdate()
      return data.job || fallbackJob
    }
  } catch {
    // fallback local
  }

  const current = await fetchJobs(false)
  const updated = [fallbackJob, ...current]
  safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(updated))
  broadcastCareersUpdate()
  return fallbackJob
}

export async function updateJob(
  id: string,
  updates: Partial<JobOpeningRecord>
): Promise<JobOpeningRecord | null> {
  try {
    const res = await fetch('/api/careers/jobs', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates }),
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.jobs)) {
        safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(data.jobs))
      }
      broadcastCareersUpdate()
      return data.job || null
    }
  } catch {
    // fallback local
  }

  const current = await fetchJobs(false)
  const idx = current.findIndex((j) => j.id === id)
  if (idx >= 0) {
    current[idx] = { ...current[idx], ...updates, id }
    safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(current))
    broadcastCareersUpdate()
    return current[idx]
  }
  return null
}

export async function deleteJob(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/careers/jobs?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.jobs)) {
        safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(data.jobs))
      }
      broadcastCareersUpdate()
      return true
    }
  } catch {
    // fallback local
  }

  const current = await fetchJobs(false)
  const updated = current.filter((j) => j.id !== id)
  safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(updated))
  broadcastCareersUpdate()
  return true
}

export function getCachedJobApplications(): JobApplicationRecord[] | null {
  const cached = safeGetItem(APPS_STORAGE_KEY)
  if (cached) {
    try {
      const parsed = JSON.parse(cached)
      if (Array.isArray(parsed)) return parsed
    } catch {}
  }
  return null
}

export async function fetchJobApplications(): Promise<JobApplicationRecord[]> {
  try {
    const res = await fetch('/api/careers/applications', { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.applications)) {
        safeSetItem(APPS_STORAGE_KEY, JSON.stringify(data.applications))
        return data.applications
      }
    }
  } catch {
    // fallback below
  }

  return getCachedJobApplications() || []
}

export async function submitJobApplication(payload: {
  job_id: string
  job_title: string
  department: string
  applicant_name: string
  phone: string
  email: string
  qualification: string
  experience_years: string
  current_organization?: string
  resume_url?: string
  cover_note?: string
}): Promise<{ success: boolean; reference_no: string; application?: JobApplicationRecord }> {
  const res = await fetch('/api/careers/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error || 'Could not submit application.')
  }

  const data = await res.json()
  if (data?.application) {
    const current = getCachedJobApplications() || []
    safeSetItem(APPS_STORAGE_KEY, JSON.stringify([data.application, ...current]))
    broadcastCareersUpdate()
  }

  return {
    success: true,
    reference_no: data.reference_no,
    application: data.application,
  }
}

export async function updateJobApplicationStatus(
  id: string,
  status: JobApplicationRecord['status']
): Promise<boolean> {
  try {
    const res = await fetch('/api/careers/applications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    if (res.ok) {
      const current = getCachedJobApplications() || []
      const updated = current.map((a) => (a.id === id ? { ...a, status } : a))
      safeSetItem(APPS_STORAGE_KEY, JSON.stringify(updated))
      broadcastCareersUpdate()
      return true
    }
  } catch {
    // fallback
  }

  return false
}

// ==========================================
// CAREER DEPARTMENTS & HR CONTACTS
// ==========================================

export function getCachedCareerMeta(): {
  departments: string[] | null
  hrContacts: HrContactRecord[] | null
} {
  let departments: string[] | null = null
  let hrContacts: HrContactRecord[] | null = null

  const cachedDepts = safeGetItem(DEPTS_STORAGE_KEY)
  if (cachedDepts) {
    try {
      const parsed = JSON.parse(cachedDepts)
      if (Array.isArray(parsed)) departments = parsed
    } catch {}
  }

  const cachedHrs = safeGetItem(HRS_STORAGE_KEY)
  if (cachedHrs) {
    try {
      const parsed = JSON.parse(cachedHrs)
      if (Array.isArray(parsed)) hrContacts = parsed
    } catch {}
  }

  return { departments, hrContacts }
}

export async function fetchCareerMeta(): Promise<{
  departments: string[]
  hrContacts: HrContactRecord[]
}> {
  try {
    const res = await fetch('/api/careers/meta', { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      const departments = Array.isArray(data?.departments) ? data.departments : [...SEED_CAREER_DEPARTMENTS]
      const hrContacts = Array.isArray(data?.hrContacts) ? data.hrContacts : [...SEED_HR_CONTACTS]
      safeSetItem(DEPTS_STORAGE_KEY, JSON.stringify(departments))
      safeSetItem(HRS_STORAGE_KEY, JSON.stringify(hrContacts))
      return { departments, hrContacts }
    }
  } catch {
    // fallback below
  }

  const cached = getCachedCareerMeta()
  return {
    departments: cached.departments || [...SEED_CAREER_DEPARTMENTS],
    hrContacts: cached.hrContacts || [...SEED_HR_CONTACTS],
  }
}

export async function addCareerDepartment(name: string): Promise<string[]> {
  try {
    const res = await fetch('/api/careers/meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'department', name }),
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.departments)) {
        safeSetItem(DEPTS_STORAGE_KEY, JSON.stringify(data.departments))
        broadcastCareersUpdate()
        return data.departments
      }
    }
  } catch {}

  const { departments } = await fetchCareerMeta()
  const clean = name.trim()
  if (clean && !departments.includes(clean)) {
    const updated = [...departments, clean]
    safeSetItem(DEPTS_STORAGE_KEY, JSON.stringify(updated))
    broadcastCareersUpdate()
    return updated
  }
  return departments
}

export async function deleteCareerDepartment(name: string): Promise<string[]> {
  try {
    const res = await fetch(`/api/careers/meta?type=department&name=${encodeURIComponent(name)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.departments)) {
        safeSetItem(DEPTS_STORAGE_KEY, JSON.stringify(data.departments))
        broadcastCareersUpdate()
        return data.departments
      }
    }
  } catch {}

  const { departments } = await fetchCareerMeta()
  const updated = departments.filter((d) => d !== name)
  safeSetItem(DEPTS_STORAGE_KEY, JSON.stringify(updated))
  broadcastCareersUpdate()
  return updated
}

export async function saveHrContact(
  contact: Omit<HrContactRecord, 'id'> & { id?: string }
): Promise<HrContactRecord[]> {
  try {
    const res = await fetch('/api/careers/meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'hr_contact', contact }),
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.hrContacts)) {
        safeSetItem(HRS_STORAGE_KEY, JSON.stringify(data.hrContacts))
        broadcastCareersUpdate()
        return data.hrContacts
      }
    }
  } catch {}

  const { hrContacts } = await fetchCareerMeta()
  const id = contact.id || `hr-${Date.now()}`
  const record: HrContactRecord = { ...contact, id }
  const idx = hrContacts.findIndex((h) => h.id === id)
  const updated = idx >= 0 ? hrContacts.map((h) => (h.id === id ? record : h)) : [record, ...hrContacts]
  safeSetItem(HRS_STORAGE_KEY, JSON.stringify(updated))
  broadcastCareersUpdate()
  return updated
}

export async function deleteHrContact(id: string): Promise<HrContactRecord[]> {
  try {
    const res = await fetch(`/api/careers/meta?type=hr_contact&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.hrContacts)) {
        safeSetItem(HRS_STORAGE_KEY, JSON.stringify(data.hrContacts))
        broadcastCareersUpdate()
        return data.hrContacts
      }
    }
  } catch {}

  const { hrContacts } = await fetchCareerMeta()
  const updated = hrContacts.filter((h) => h.id !== id)
  safeSetItem(HRS_STORAGE_KEY, JSON.stringify(updated))
  broadcastCareersUpdate()
  return updated
}
