import { NextResponse } from 'next/server'
import { SEED_JOB_OPENINGS, slugifyJobTitle } from '@/config/careers'
import { JobOpeningRecord } from '@/app/admin/types'
import { createAdminClient, isSupabaseCircuitOpen } from '@/lib/supabase/admin'

let inMemoryJobs: JobOpeningRecord[] = [...SEED_JOB_OPENINGS]

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const activeOnly = searchParams.get('activeOnly') === 'true'

  let jobs = [...inMemoryJobs]

  if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const supabase = createAdminClient()
      const { data, error } = await supabase
        .from('job_openings')
        .select('*')
        .order('posted_at', { ascending: false })

      if (!error && Array.isArray(data) && data.length > 0) {
        jobs = data as JobOpeningRecord[]
        inMemoryJobs = jobs
      }
    } catch {
      // Fallback to in-memory seed jobs
    }
  }

  if (activeOnly) {
    jobs = jobs.filter((j) => j.is_active)
  }

  return NextResponse.json({ success: true, jobs })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body.title?.trim() || !body.department?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Job title and department are required.' },
        { status: 400 }
      )
    }

    const baseSlug = slugifyJobTitle(body.slug || body.title) || `job-${Date.now()}`
    let uniqueSlug = baseSlug
    let counter = 2
    while (inMemoryJobs.some((j) => j.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter++}`
    }

    const newJob: JobOpeningRecord = {
      id: `job-${Date.now()}`,
      slug: uniqueSlug,
      title: body.title.trim(),
      department: body.department.trim(),
      employment_type: body.employment_type || 'Full-Time',
      work_mode: body.work_mode || 'On-Site',
      experience: body.experience?.trim() || '1–3 Years',
      location: body.location?.trim() || 'Bariatu, Ranchi',
      salary_range: body.salary_range?.trim() || '',
      qualification: body.qualification?.trim() || 'Relevant Degree / Diploma',
      summary: body.summary?.trim() || '',
      responsibilities: Array.isArray(body.responsibilities) ? body.responsibilities : [],
      requirements: Array.isArray(body.requirements) ? body.requirements : [],
      hr_contact_id: body.hr_contact_id || 'hr-001',
      is_active: body.is_active !== false,
      posted_at: new Date().toISOString().split('T')[0],
      closing_date: body.closing_date || undefined,
    }

    inMemoryJobs = [newJob, ...inMemoryJobs]

    if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const supabase = createAdminClient()
        await supabase.from('job_openings').insert(newJob)
      } catch {
        // Optional Supabase persistence
      }
    }

    return NextResponse.json({ success: true, job: newJob, jobs: inMemoryJobs }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to create job' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { id, ...updates } = body
    if (!id) {
      return NextResponse.json({ success: false, error: 'Job ID is required.' }, { status: 400 })
    }

    const idx = inMemoryJobs.findIndex((j) => j.id === id)
    if (idx === -1) {
      return NextResponse.json({ success: false, error: 'Job not found.' }, { status: 404 })
    }

    const updatedJob: JobOpeningRecord = {
      ...inMemoryJobs[idx],
      ...updates,
      id,
    }
    inMemoryJobs[idx] = updatedJob

    if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const supabase = createAdminClient()
        await supabase.from('job_openings').update(updates).eq('id', id)
      } catch {
        // Optional Supabase persistence
      }
    }

    return NextResponse.json({ success: true, job: updatedJob, jobs: inMemoryJobs })
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to update job' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ success: false, error: 'Job ID is required.' }, { status: 400 })
    }

    inMemoryJobs = inMemoryJobs.filter((j) => j.id !== id)

    if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const supabase = createAdminClient()
        await supabase.from('job_openings').delete().eq('id', id)
      } catch {
        // Optional Supabase persistence
      }
    }

    return NextResponse.json({ success: true, jobs: inMemoryJobs })
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to delete job' },
      { status: 500 }
    )
  }
}
