import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SEED_DOCTORS } from '@/config/constants'
import { departments } from '@/config/navigation'
import { DoctorProfileView } from '@/components/doctors/DoctorProfileView'

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const doctor = SEED_DOCTORS.find((d) => d.slug === slug)
  if (!doctor) {
    const formattedName = slug
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
    return {
      title: `${formattedName} | Clinica Cure Hospital`,
      description: `Consult ${formattedName} at Clinica Cure Hospital, Bariatu, Ranchi.`,
    }
  }

  return {
    title: `${doctor.name} - ${doctor.designation} | Clinica Cure Hospital`,
    description: `Consult ${doctor.name} (${(doctor.qualifications || []).join(
      ', '
    )}), ${doctor.designation} at Clinica Cure Hospital, Behind Vishal Mega Mart, Gandhi Vihar, Kiran Enclave, Bariatu, Ranchi – 834009 (Jharkhand).`,
  }
}

export default async function DoctorProfilePage({ params }: PageProps) {
  const { slug } = await params
  const seedDoctor = SEED_DOCTORS.find((d) => d.slug === slug)

  const doctor = seedDoctor || {
    slug,
    name: slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    designation: 'Specialist Consultant',
    departments: ['general-medicine'],
    qualifications: [],
    is_active: true,
    _needsClientLookup: true,
  }

  // Primary department
  const primaryDeptSlug = doctor.departments?.[0] || 'general-medicine'
  const departmentObj =
    departments.find(
      (d) => d.slug === primaryDeptSlug || d.aliases?.includes(primaryDeptSlug)
    ) || null

  return (
    <DoctorProfileView
      initialDoctor={doctor}
      allDoctors={SEED_DOCTORS}
      department={departmentObj}
    />
  )
}
