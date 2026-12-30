'use client'

import { useState, useEffect } from 'react'
import { SEED_DOCTORS } from '@/config/constants'
import { safeGetItem } from '@/app/admin/lib/safeStorage'
import { DoctorScheduleItem } from '@/app/admin/types'

export interface LiveDoctorItem {
  id?: string
  name: string
  slug: string
  designation: string
  department?: string
  department_slug?: string
  department_name?: string
  departments: string[]
  qualifications: string[]
  specializations?: string[]
  short_title?: string
  experience?: string
  experience_years?: string
  gender?: string
  profile_image?: string
  is_active?: boolean
  is_on_leave?: boolean
  is_trashed?: boolean
  schedule_sessions?: DoctorScheduleItem[]
  expertise?: Array<{ title: string; description?: string }>
}

function isPlaceholderImage(url?: string): boolean {
  if (!url) return true
  return (
    url.includes('/images/doctors/doctor-male.svg') ||
    url.includes('/images/doctors/doctor-female.svg') ||
    url.includes('/images/doctors/doctor-placeholder.svg')
  )
}

function mergeDoctorLists(base: LiveDoctorItem[], overrides: any[]): LiveDoctorItem[] {
  const map = new Map<string, LiveDoctorItem>()
  base.forEach((d) => map.set(d.slug, d))

  overrides.forEach((item) => {
    if (!item?.slug) return
    const existing = map.get(item.slug)
    const depts = Array.isArray(item.departments) && item.departments.length > 0
      ? item.departments
      : item.department_slug
        ? Array.from(new Set([...(existing?.departments || []), item.department_slug]))
        : existing?.departments || []

    // Do not let a default SVG placeholder overwrite a real custom photo
    const resolvedImage =
      item.profile_image && (!isPlaceholderImage(item.profile_image) || isPlaceholderImage(existing?.profile_image))
        ? item.profile_image
        : existing?.profile_image || item.profile_image

    map.set(item.slug, {
      ...existing,
      ...item,
      profile_image: resolvedImage,
      departments: depts,
      qualifications: item.qualifications || existing?.qualifications || [],
    })
  })

  return Array.from(map.values()).filter((d) => d.is_active !== false && d.is_trashed !== true)
}

function readAdminDoctorsFromStorage(): any[] {
  const cached = safeGetItem('clinicacure_admin_doctors')
  if (!cached) return []
  try {
    const parsed = JSON.parse(cached)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function useLiveDoctors(): LiveDoctorItem[] {
  const [doctors, setDoctors] = useState<LiveDoctorItem[]>(() => [...SEED_DOCTORS])

  useEffect(() => {
    let mounted = true

    const syncFromStorage = () => {
      const localOverrides = readAdminDoctorsFromStorage()
      if (localOverrides.length > 0 && mounted) {
        setDoctors(mergeDoctorLists([...SEED_DOCTORS], localOverrides))
      }
    }

    // 1. Immediate hydration from localStorage
    syncFromStorage()

    // 2. Fetch live Supabase + seed doctors from /api/doctors?includeAll=1 so Draft/Trash/Edits in Supabase are authoritative
    const loadFromApi = async () => {
      try {
        const res = await fetch('/api/doctors?includeAll=1', { cache: 'no-store' })
        if (!res.ok) return
        const json = await res.json()
        if (mounted && Array.isArray(json?.data) && json.data.length > 0) {
          const localOverrides = readAdminDoctorsFromStorage()
          const dbSlugs = new Set(
            json.data.filter((d: any) => d?._fromDb && d?.slug).map((d: any) => d.slug)
          )
          // Only apply localStorage items for slugs not yet in Supabase
          const localOnly = localOverrides.filter((d: any) => d?.slug && !dbSlugs.has(d.slug))
          let merged = mergeDoctorLists([...SEED_DOCTORS], localOnly)
          merged = mergeDoctorLists(merged, json.data)
          if (mounted) {
            setDoctors(merged)
          }
        }
      } catch {
        // ignore offline/circuit fallback
      }
    }

    loadFromApi()

    const handleUpdate = () => {
      syncFromStorage()
      loadFromApi()
    }

    window.addEventListener('clinicacure_doctor_updated', handleUpdate)
    window.addEventListener('storage', handleUpdate)

    return () => {
      mounted = false
      window.removeEventListener('clinicacure_doctor_updated', handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [])

  return doctors
}
