import type { Metadata } from 'next'
import CareersDirectory from '@/components/careers/CareersDirectory'
import { SEED_JOB_OPENINGS } from '@/config/careers'

export const metadata: Metadata = {
  title: 'Careers & Hospital Jobs in Ranchi | Clinica Cure Hospital',
  description:
    'Explore current medical, nursing, paramedical, and hospital administration job openings at Clinica Cure Hospital, Bariatu, Ranchi.',
}

export default function CareersPage() {
  const activeJobs = SEED_JOB_OPENINGS.filter((j) => j.is_active)

  return (
    <div className="min-h-screen bg-[#F6FBFA]">
      {/* Centered Hero Banner with Subtle Healthcare Background */}
      <section className="relative overflow-hidden bg-[#EAF7F4] pt-14 sm:pt-20 pb-14 sm:pb-16">
        {/* Background Medical Team Photo */}
        <div className="absolute inset-0 pointer-events-none select-none z-0">
          <img
            src="/images/core-partners-team.webp"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover object-[center_20%] opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#EAF7F4]/85 via-[#F6FBFA]/90 to-[#F6FBFA]" />
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[320px] rounded-full bg-[#26B09A]/15 blur-3xl" />
        </div>

        <div className="max-w-3xl mx-auto px-4 md:px-8 text-center relative z-10">
          <h1 className="font-display font-bold text-slate-900 text-3xl sm:text-4xl lg:text-[42px] leading-tight">
            Careers at <span className="text-[#0E746D]">CLINICA CURE</span>
          </h1>
          <p className="mt-3.5 text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl mx-auto">
            Join our team of dedicated healthcare professionals{' '}
            <br className="hidden sm:inline" />
            and make a difference in people&apos;s lives
          </p>
        </div>
      </section>

      {/* Dynamic Job Directory */}
      <div id="open-positions" className="pt-8 sm:pt-10">
        <CareersDirectory initialJobs={activeJobs} />
      </div>
    </div>
  )
}
