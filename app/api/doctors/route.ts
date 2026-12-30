import { NextResponse } from 'next/server'
import { SEED_DOCTORS } from '@/config/constants'
import { createAdminClient, isSupabaseCircuitOpen } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function buildInitialDoctorPayload(doc: any) {
  const deptSlug = doc.department_slug || doc.departments?.[0] || 'general-medicine'
  const deptName =
    doc.department_name ||
    deptSlug.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())

  return {
    name: doc.name,
    slug: doc.slug,
    designation: doc.designation || 'Consultant Specialist',
    short_title: doc.short_title || 'Consultant Specialist',
    qualifications: Array.isArray(doc.qualifications) ? doc.qualifications : ['MBBS', 'MD'],
    profile_image:
      doc.profile_image ||
      (doc.gender === 'Female'
        ? '/images/doctors/doctor-female.svg'
        : '/images/doctors/doctor-male.svg'),
    gender: doc.gender || 'Male',
    department_name: deptName,
    department_slug: deptSlug,
    departments: Array.isArray(doc.departments) && doc.departments.length > 0
      ? doc.departments
      : [deptSlug],
    specializations: Array.isArray(doc.specializations) ? doc.specializations : [],
    experience_years: doc.experience_years || (doc.experience?.includes('Year') ? doc.experience : '10+ Years'),
    consultation_fee: typeof doc.consultation_fee === 'number' ? doc.consultation_fee : 600,
    is_active: doc.is_active ?? true,
    is_on_leave: doc.is_on_leave ?? false,
    is_trashed: doc.is_trashed ?? false,
  }
}

function sanitizeDbPayload(data: Record<string, any>) {
  const payload: Record<string, any> = {
    name: data.name,
    slug: data.slug,
    designation: data.designation,
    short_title: data.short_title,
    qualifications: data.qualifications,
    bio: data.bio,
    short_bio: data.short_bio,
    quote: data.quote,
    profile_image: data.profile_image,
    consultation_fee: data.consultation_fee,
    gender: data.gender,
    department_name: data.department_name,
    department_slug: data.department_slug,
    departments: data.departments,
    seniority_badge: data.seniority_badge,
    experience_years: data.experience_years,
    procedures_count: data.procedures_count,
    expertise_highlight: data.expertise_highlight,
    care_approach: data.care_approach,
    specializations: data.specializations,
    expertise: data.expertise,
    metric_badges: data.metric_badges,
    schedule_sessions: data.schedule_sessions,
    cta_banner: data.cta_banner,
    is_active: data.is_active,
    is_on_leave: data.is_on_leave,
    is_trashed: data.is_trashed,
    seo_title: data.seo_title,
    seo_description: data.seo_description,
    updated_at: new Date().toISOString(),
  }

  if (typeof data.id === 'string' && UUID_REGEX.test(data.id)) {
    payload.id = data.id
  }

  // Remove undefined keys so partial updates don't overwrite existing columns with null
  Object.keys(payload).forEach((k) => {
    if (payload[k] === undefined) delete payload[k]
  })

  return payload
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const department = searchParams.get('department')?.toLowerCase()
  const includeAll = searchParams.get('includeAll') === '1'

  let doctors: any[] = SEED_DOCTORS.map((d) => buildInitialDoctorPayload(d))

  if (!isSupabaseCircuitOpen()) {
    try {
      const supabase = createAdminClient()
      const { data: dbDoctors, error } = await supabase
        .from('doctors')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })

      if (!error && Array.isArray(dbDoctors) && dbDoctors.length > 0) {
        const slugMap = new Map<string, any>()
        doctors.forEach((d) => slugMap.set(d.slug, d))
        dbDoctors.forEach((d) => {
          const existing = slugMap.get(d.slug)
          slugMap.set(d.slug, {
            ...existing,
            ...d,
            _fromDb: true,
            department_name:
              d.department_name ||
              existing?.department_name ||
              (d.department_slug
                ? d.department_slug.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())
                : 'General Medicine'),
            departments:
              Array.isArray(d.departments) && d.departments.length > 0
                ? d.departments
                : d.department_slug
                  ? [d.department_slug]
                  : existing?.departments || [],
            qualifications:
              Array.isArray(d.qualifications) && d.qualifications.length > 0
                ? d.qualifications
                : existing?.qualifications || [],
          })
        })
        doctors = Array.from(slugMap.values())
      }
    } catch {
      // Supabase optional fallback
    }
  }

  if (!includeAll) {
    doctors = doctors.filter((d) => d.is_active !== false && d.is_trashed !== true)
  }

  if (department) {
    doctors = doctors.filter((doc) => {
      const depts = (doc.departments || []).map((d: string) => d?.toLowerCase())
      const deptSlug = doc.department_slug?.toLowerCase()
      const deptName = (doc.department_name || doc.department || '').toLowerCase()
      return depts.includes(department) || deptSlug === department || deptName === department
    })
  }

  return NextResponse.json({ success: true, data: doctors })
}

async function uploadDataUrlToStorage(
  supabase: ReturnType<typeof createAdminClient>,
  slug: string,
  dataUrl: string
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return dataUrl

  try {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
    if (!match) return dataUrl

    const contentType = match[1]
    const base64Data = match[2]
    const ext = contentType.includes('webp')
      ? 'webp'
      : contentType.includes('png')
        ? 'png'
        : 'jpg'
    const buffer = Buffer.from(base64Data, 'base64')
    const bucket = 'media'

    // Ensure public 'media' bucket exists
    const { data: bucketInfo } = await supabase.storage.getBucket(bucket)
    if (!bucketInfo) {
      await supabase.storage.createBucket(bucket, { public: true })
    }

    const filePath = `doctors/${slug}-${Date.now()}.${ext}`
    const { error: uploadErr } = await supabase.storage
      .from(bucket)
      .upload(filePath, buffer, { contentType, upsert: true })

    if (uploadErr) {
      console.warn('[Doctors API] Storage upload failed, keeping data URL:', uploadErr.message)
      return dataUrl
    }

    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(filePath)
    return publicData?.publicUrl || dataUrl
  } catch (err) {
    console.warn('[Doctors API] Storage upload exception:', err)
    return dataUrl
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body?.name || !body?.slug) {
      return NextResponse.json(
        { success: false, error: 'Doctor name and slug are required.' },
        { status: 400 }
      )
    }

    if (isSupabaseCircuitOpen()) {
      return NextResponse.json({ success: true, data: body, persisted: false })
    }

    const supabase = createAdminClient()
    const seedMatch = SEED_DOCTORS.find((d) => d.slug === body.slug)
    const merged = {
      ...(seedMatch ? buildInitialDoctorPayload(seedMatch) : {}),
      ...body,
    }

    if (typeof merged.profile_image === 'string' && merged.profile_image.startsWith('data:image/')) {
      merged.profile_image = await uploadDataUrlToStorage(supabase, merged.slug, merged.profile_image)
    }

    const payload = sanitizeDbPayload(merged)

    const { data, error } = await supabase
      .from('doctors')
      .upsert(payload, { onConflict: 'slug' })
      .select()
      .single()

    if (error) {
      console.error('[Doctors API POST] Supabase error:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data, persisted: true })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to save doctor' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const slugs: string[] = Array.isArray(body?.slugs)
      ? body.slugs
      : body?.slug
        ? [body.slug]
        : []
    const updates = body?.updates || {}

    if (slugs.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Doctor slug(s) required.' },
        { status: 400 }
      )
    }

    if (isSupabaseCircuitOpen()) {
      return NextResponse.json({ success: true, persisted: false })
    }

    const supabase = createAdminClient()
    const { data: existingRows } = await supabase
      .from('doctors')
      .select('*')
      .in('slug', slugs)

    const existingMap = new Map<string, any>()
    ;(existingRows || []).forEach((r) => existingMap.set(r.slug, r))

    const rowsToUpsert = slugs.map((slug) => {
      const dbRow = existingMap.get(slug)
      const seedRow = SEED_DOCTORS.find((d) => d.slug === slug)
      const base = dbRow || (seedRow ? buildInitialDoctorPayload(seedRow) : { name: slug, slug, designation: 'Specialist Consultant' })
      const nextDeptSlug = updates.department_slug ?? base.department_slug
      const nextDepts = updates.department_slug
        ? Array.from(new Set([updates.department_slug, ...(base.departments || []).filter((d: string) => d !== base.department_slug)]))
        : base.departments
      return sanitizeDbPayload({
        ...base,
        ...updates,
        slug,
        department_slug: nextDeptSlug,
        departments: nextDepts,
      })
    })

    const { error } = await supabase
      .from('doctors')
      .upsert(rowsToUpsert, { onConflict: 'slug' })

    if (error) {
      console.error('[Doctors API PATCH] Supabase error:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, persisted: true })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update doctor(s)' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json()
    const slugs: string[] = Array.isArray(body?.slugs)
      ? body.slugs
      : body?.slug
        ? [body.slug]
        : []

    if (slugs.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Doctor slug(s) required.' },
        { status: 400 }
      )
    }

    if (isSupabaseCircuitOpen()) {
      return NextResponse.json({ success: true, persisted: false })
    }

    const supabase = createAdminClient()
    const { error } = await supabase.from('doctors').delete().in('slug', slugs)

    if (error) {
      console.error('[Doctors API DELETE] Supabase error:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, persisted: true })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete doctor(s)' },
      { status: 500 }
    )
  }
}
