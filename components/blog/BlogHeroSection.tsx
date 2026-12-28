import Link from 'next/link'

export default function BlogHeroSection() {
  return (
    <section className="relative overflow-hidden bg-[#F0F8FC] border-b border-slate-200/80 py-12 sm:py-14 md:py-16 lg:py-20 min-h-[280px] sm:min-h-[310px] md:min-h-[340px] lg:min-h-[370px] flex items-center">
      {/* Background Graphic / Ambient Hospital Image */}
      <div className="absolute right-0 top-0 bottom-0 w-full md:w-[48%] lg:w-[50%] xl:w-[52%] pointer-events-none select-none z-0">
        <div className="relative w-full h-full">
          <img
            src="/images/patient-stories-hero-clean.webp"
            alt="Clinica Cure Medical Library & Health Insights"
            className="w-full h-full object-cover object-right lg:object-center [mask-image:linear-gradient(to_right,transparent_0%,black_18%,black_100%)] opacity-25 md:opacity-85 lg:opacity-95"
          />
        </div>
      </div>

      {/* Seamless Unified Overlay across the section */}
      <div className="absolute inset-0 pointer-events-none select-none z-[1] bg-gradient-to-r from-[#F0F8FC] via-[#F0F8FC]/95 via-35% md:via-[#F0F8FC]/75 md:via-45% lg:via-transparent to-transparent" />

      <div className="max-w-[1400px] mx-auto px-4 md:px-5 lg:px-8 relative z-10 w-full">
        <div className="max-w-2xl lg:max-w-3xl">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
            <Link href="/" className="hover:text-[#0E746D] transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-slate-700 font-medium">Health Blog &amp; Medical Library</span>
          </div>

          {/* Heading */}
          <h1 className="font-display font-semibold text-slate-900 text-2xl sm:text-3xl md:text-[36px] lg:text-[44px] leading-[1.15] tracking-tight">
            Clinica Cure <br />
            <span className="text-[#0E746D]">Health &amp; Wellness</span> Blog
          </h1>

          {/* Description */}
          <p className="mt-3.5 text-base text-slate-600 leading-relaxed max-w-xl">
            Trusted health articles, preventive care tips, and patient guides from Clinica Cure Hospital, Bariatu, Ranchi.
          </p>
        </div>
      </div>
    </section>
  )
}
