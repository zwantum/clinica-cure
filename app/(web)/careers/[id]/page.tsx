import type { Metadata } from 'next'
import JobDetailClient from '@/components/careers/JobDetailClient'
import { SEED_JOB_OPENINGS } from '@/config/careers'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const job = SEED_JOB_OPENINGS.find((j) => j.slug === id || j.id === id)

  if (!job) {
    return {
      title: 'Career Opportunity | Clinica Cure Hospital',
      description: 'Apply for healthcare and hospital career opportunities at Clinica Cure Hospital, Ranchi.',
    }
  }

  return {
    title: `${job.title} | Careers at Clinica Cure Hospital`,
    description: job.summary,
  }
}

export default async function CareerSinglePage({ params }: PageProps) {
  const { id } = await params
  const initialJob = SEED_JOB_OPENINGS.find((j) => j.slug === id || j.id === id) || null

  return <JobDetailClient jobId={id} initialJob={initialJob} />
}
