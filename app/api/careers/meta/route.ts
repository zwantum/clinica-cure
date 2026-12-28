import { NextResponse } from 'next/server'
import { SEED_CAREER_DEPARTMENTS, SEED_HR_CONTACTS } from '@/config/careers'
import { HrContactRecord } from '@/app/admin/types'
import { createAdminClient, isSupabaseCircuitOpen } from '@/lib/supabase/admin'

let inMemoryDepartments: string[] = [...SEED_CAREER_DEPARTMENTS]
let inMemoryHrContacts: HrContactRecord[] = [...SEED_HR_CONTACTS]

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const supabase = createAdminClient()
      const [deptsRes, hrsRes] = await Promise.all([
        supabase.from('career_departments').select('name').order('created_at', { ascending: true }),
        supabase.from('career_hr_contacts').select('*').order('created_at', { ascending: true }),
      ])

      if (!deptsRes.error && Array.isArray(deptsRes.data) && deptsRes.data.length > 0) {
        inMemoryDepartments = deptsRes.data.map((d) => d.name)
      }
      if (!hrsRes.error && Array.isArray(hrsRes.data) && hrsRes.data.length > 0) {
        inMemoryHrContacts = hrsRes.data as HrContactRecord[]
      }
    } catch {
      // Fallback to in-memory seed
    }
  }

  return NextResponse.json({
    success: true,
    departments: inMemoryDepartments,
    hrContacts: inMemoryHrContacts,
  })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()

    // Add department
    if (body.type === 'department') {
      const name = (body.name || '').trim()
      if (!name) {
        return NextResponse.json({ success: false, error: 'Department name is required.' }, { status: 400 })
      }
      if (!inMemoryDepartments.some((d) => d.toLowerCase() === name.toLowerCase())) {
        inMemoryDepartments = [...inMemoryDepartments, name]
      }

      if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
        try {
          const supabase = createAdminClient()
          await supabase.from('career_departments').upsert({ id: `dept-${Date.now()}`, name }, { onConflict: 'name' })
        } catch {}
      }

      return NextResponse.json({ success: true, departments: inMemoryDepartments })
    }

    // Add or update HR contact
    if (body.type === 'hr_contact') {
      const contact = body.contact || {}
      if (!contact.name?.trim() || !contact.email?.trim()) {
        return NextResponse.json({ success: false, error: 'HR name and email are required.' }, { status: 400 })
      }

      const id = contact.id || `hr-${Date.now()}`
      const record: HrContactRecord = {
        id,
        name: contact.name.trim(),
        designation: contact.designation?.trim() || 'HR & Talent Acquisition',
        email: contact.email.trim(),
        phone: contact.phone?.trim() || '+91 92633 97076',
        photo_url: contact.photo_url?.trim() || '',
      }

      const idx = inMemoryHrContacts.findIndex((h) => h.id === id)
      if (idx >= 0) {
        inMemoryHrContacts[idx] = record
      } else {
        inMemoryHrContacts = [record, ...inMemoryHrContacts]
      }

      if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
        try {
          const supabase = createAdminClient()
          await supabase.from('career_hr_contacts').upsert(record, { onConflict: 'id' })
        } catch {}
      }

      return NextResponse.json({ success: true, contact: record, hrContacts: inMemoryHrContacts })
    }

    return NextResponse.json({ success: false, error: 'Invalid meta operation' }, { status: 400 })
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to save career meta' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    if (type === 'department') {
      const name = searchParams.get('name')
      if (name) {
        inMemoryDepartments = inMemoryDepartments.filter((d) => d !== name)
        if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
          try {
            const supabase = createAdminClient()
            await supabase.from('career_departments').delete().eq('name', name)
          } catch {}
        }
      }
      return NextResponse.json({ success: true, departments: inMemoryDepartments })
    }

    if (type === 'hr_contact') {
      const id = searchParams.get('id')
      if (id) {
        inMemoryHrContacts = inMemoryHrContacts.filter((h) => h.id !== id)
        if (!isSupabaseCircuitOpen() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
          try {
            const supabase = createAdminClient()
            await supabase.from('career_hr_contacts').delete().eq('id', id)
          } catch {}
        }
      }
      return NextResponse.json({ success: true, hrContacts: inMemoryHrContacts })
    }

    return NextResponse.json({ success: false, error: 'Invalid delete type' }, { status: 400 })
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to delete item' },
      { status: 500 }
    )
  }
}
