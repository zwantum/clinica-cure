import { NextResponse } from 'next/server'
import { JobApplicationRecord } from '@/app/admin/types'
import { createAdminClient, isSupabaseCircuitOpen } from '@/lib/supabase/admin'
import { sendCareerApplicationNotificationEmail } from '@/lib/email'

let inMemoryApplications: JobApplicationRecord[] = [
  {
    id: 'app-001',
    reference_no: 'CAR-2026-4102',
    job_id: 'job-001',
    job_title: 'ICU Staff Nurse (Critical Care)',
    department: 'Nursing & Critical Care',
    applicant_name: 'Anjali Kumari',
    phone: '+91 98351 22410',
    email: 'anjali.nursing@gmail.com',
    qualification: 'B.Sc. Nursing (JNC Registered)',
    experience_years: '3 Years',
    current_organization: 'Pulse Care Hospital, Ranchi',
    resume_url: 'Anjali_Kumari_ICU_CV.pdf',
    cover_note: 'Experienced in ventilator management, central line care, and 12-bed surgical ICU shifts.',
    status: 'shortlisted',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'app-002',
    reference_no: 'CAR-2026-4108',
    job_id: 'job-002',
    job_title: 'Resident Medical Officer (RMO)',
    department: 'Emergency & Inpatient Care',
    applicant_name: 'Dr. Rohit Kumar Sinha',
    phone: '+91 94311 77652',
    email: 'dr.rohitsinha@gmail.com',
    qualification: 'MBBS',
    experience_years: '2 Years',
    current_organization: 'Sadar Hospital Trauma Unit',
    resume_url: 'Dr_Rohit_Sinha_RMO.pdf',
    cover_note: 'Available for immediate joining for rotational emergency and IPD ward shifts.',
    status: 'new',
    created_at: new Date(Date.now() - 3600000 * 10).toISOString(),
  },
]

export const dynamic = 'force-dynamic'

export async function GET() {
  let applications = [...inMemoryApplications]

  if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const supabase = createAdminClient()
      const { data, error } = await supabase
        .from('job_applications')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && Array.isArray(data) && data.length > 0) {
        applications = data as JobApplicationRecord[]
        inMemoryApplications = applications
      }
    } catch {
      // Fallback to in-memory
    }
  }

  return NextResponse.json({ success: true, applications })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body.applicant_name?.trim() || !body.phone?.trim() || !body.email?.trim() || !body.job_title?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Name, phone, email, and job role are required.' },
        { status: 400 }
      )
    }

    const refNo = `CAR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
    const newApplication: JobApplicationRecord = {
      id: `app-${Date.now()}`,
      reference_no: refNo,
      job_id: body.job_id || '',
      job_title: body.job_title.trim(),
      department: body.department?.trim() || 'Hospital Operations',
      applicant_name: body.applicant_name.trim(),
      phone: body.phone.trim(),
      email: body.email.trim(),
      qualification: body.qualification?.trim() || 'Not specified',
      experience_years: body.experience_years?.trim() || 'Fresher / <1 Year',
      current_organization: body.current_organization?.trim() || '',
      resume_url: body.resume_url?.trim() || '',
      cover_note: body.cover_note?.trim() || '',
      status: 'new',
      created_at: new Date().toISOString(),
    }

    inMemoryApplications = [newApplication, ...inMemoryApplications]

    if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const supabase = createAdminClient()
        await supabase.from('job_applications').insert(newApplication)
      } catch {
        // Optional Supabase persistence
      }
    }

    // Send email notification to Admin / HR asynchronously
    sendCareerApplicationNotificationEmail({
      reference_no: newApplication.reference_no,
      job_title: newApplication.job_title,
      department: newApplication.department,
      applicant_name: newApplication.applicant_name,
      phone: newApplication.phone,
      email: newApplication.email,
      qualification: newApplication.qualification,
      experience_years: newApplication.experience_years,
      current_organization: newApplication.current_organization || null,
      resume_url: newApplication.resume_url || null,
      cover_note: newApplication.cover_note || null,
      created_at: newApplication.created_at,
    }).catch((emailErr) => {
      console.warn('[Careers API] Failed to send career application email:', emailErr)
    })

    return NextResponse.json(
      { success: true, application: newApplication, reference_no: refNo },
      { status: 201 }
    )
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to submit application' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { id, status } = body
    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Application ID and status are required.' }, { status: 400 })
    }

    const idx = inMemoryApplications.findIndex((a) => a.id === id)
    if (idx === -1) {
      return NextResponse.json({ success: false, error: 'Application not found.' }, { status: 404 })
    }

    inMemoryApplications[idx] = { ...inMemoryApplications[idx], status }

    if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const supabase = createAdminClient()
        await supabase.from('job_applications').update({ status }).eq('id', id)
      } catch {
        // Optional Supabase persistence
      }
    }

    return NextResponse.json({ success: true, application: inMemoryApplications[idx] })
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to update status' },
      { status: 500 }
    )
  }
}
