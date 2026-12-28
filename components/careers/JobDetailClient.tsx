'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  MapPin,
  Clock,
  GraduationCap,
  IndianRupee,
  Briefcase,
  Send,
  CheckCircle2,
  User,
  Phone,
  Mail,
  Building2,
  FileText,
  AlertCircle,
  ChevronRight,
} from 'lucide-react'
import { JobOpeningRecord, HrContactRecord } from '@/app/admin/types'
import { submitJobApplication } from '@/app/admin/services/careers'
import { SEED_HR_CONTACTS } from '@/config/careers'
import { siteConfig } from '@/config/site'

interface JobDetailClientProps {
  jobId: string
  initialJob: JobOpeningRecord | null
}

export default function JobDetailClient({ jobId, initialJob }: JobDetailClientProps) {
  const [job, setJob] = useState<JobOpeningRecord | null>(initialJob)
  const [hrContacts, setHrContacts] = useState<HrContactRecord[]>(SEED_HR_CONTACTS)
  const [loading, setLoading] = useState(!initialJob)

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    applicant_name: '',
    phone: '',
    email: '',
    qualification: '',
    experience_years: '',
    current_organization: '',
    resume_url: '',
    cover_note: '',
  })

  // Fetch latest job and HR contacts from API in case created/edited in /admin/careers
  useEffect(() => {
    let active = true
    const loadJob = async () => {
      try {
        const [jobsRes, metaRes] = await Promise.all([
          fetch('/api/careers/jobs?activeOnly=true', { cache: 'no-store' }),
          fetch('/api/careers/meta', { cache: 'no-store' }),
        ])
        if (jobsRes.ok) {
          const data = await jobsRes.json()
          if (active && Array.isArray(data?.jobs)) {
            const found = data.jobs.find((j: JobOpeningRecord) => j.slug === jobId || j.id === jobId)
            if (found) setJob(found)
          }
        }
        if (metaRes.ok) {
          const metaData = await metaRes.json()
          if (active && Array.isArray(metaData?.hrContacts) && metaData.hrContacts.length > 0) {
            setHrContacts(metaData.hrContacts)
          }
        }
      } catch {
        // Keep initialJob
      } finally {
        if (active) setLoading(false)
      }
    }

    loadJob()
    return () => {
      active = false
    }
  }, [jobId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!job) return

    setSubmitError('')
    if (!formData.applicant_name.trim() || !formData.phone.trim() || !formData.email.trim()) {
      setSubmitError('Please fill in your full name, mobile number, and email address.')
      return
    }

    setSubmitting(true)
    try {
      const res = await submitJobApplication({
        job_id: job.id,
        job_title: job.title,
        department: job.department,
        ...formData,
      })
      setSubmittedRef(res.reference_no)
      setFormData({
        applicant_name: '',
        phone: '',
        email: '',
        qualification: '',
        experience_years: '',
        current_organization: '',
        resume_url: '',
        cover_note: '',
      })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit application. Please retry.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center bg-[#F6FBFA] px-4">
        <div className="w-9 h-9 border-3 border-[#0E746D] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading role details...</p>
      </div>
    )
  }

  if (!job) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center bg-[#F6FBFA] px-4 text-center">
        <Briefcase className="w-12 h-12 text-[#26B09A] mb-3" strokeWidth={1.5} />
        <h1 className="font-display font-bold text-slate-900 text-2xl">Position Not Found</h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-md">
          This job opening may have been filled or closed. Explore our current active vacancies.
        </p>
        <Link
          href="/careers"
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0E746D] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B5C56] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>View All Open Positions</span>
        </Link>
      </div>
    )
  }

  const assignedHr =
    hrContacts.find((h) => h.id === job.hr_contact_id) || hrContacts[0] || SEED_HR_CONTACTS[0]

  return (
    <div className="bg-[#F6FBFA] min-h-screen pb-16">
      {/* Top Breadcrumb & Header */}
      <section className="bg-white border-b border-[#DDEAE7] py-8 sm:py-10">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
            <Link href="/" className="hover:text-[#0E746D]">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/careers" className="hover:text-[#0E746D]">Careers</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-800 font-medium truncate">{job.title}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              {job.department}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              {job.employment_type}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              {job.work_mode || 'On-Site'}
            </span>
          </div>

          <h1 className="font-display font-bold text-slate-900 text-2xl sm:text-3xl lg:text-4xl leading-tight">
            {job.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#0E746D]" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0E746D]" />
              Experience: {job.experience}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-[#0E746D]" />
              {job.qualification}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              <IndianRupee className="w-4 h-4 text-[#0E746D]" />
              {job.salary_range?.trim() ? job.salary_range.replace(/^₹\s*/, '') : 'Not Disclosed'}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Split: Role Details (Left - Open Layout) + Inline Apply Form (Right) */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-8 pt-8 sm:pt-10 grid lg:grid-cols-[1.2fr_0.95fr] gap-10 items-start">
        {/* Left Column: Open Job Description (No box/border) */}
        <div className="space-y-8 py-1">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-lg sm:text-xl mb-2.5">
              About This Role
            </h2>
            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">{job.summary}</p>
          </div>

          {job.responsibilities && job.responsibilities.length > 0 && (
            <div>
              <h2 className="font-display font-bold text-slate-900 text-lg sm:text-xl mb-3">
                Key Responsibilities
              </h2>
              <ul className="space-y-2.5">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                    <span className="w-2 h-2 rounded-full bg-[#26B09A] mt-2 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.requirements && job.requirements.length > 0 && (
            <div>
              <h2 className="font-display font-bold text-slate-900 text-lg sm:text-xl mb-3">
                Qualifications &amp; Requirements
              </h2>
              <ul className="space-y-2.5">
                {job.requirements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                    <span className="w-2 h-2 rounded-full bg-[#0E746D] mt-2 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* HR Contact Person */}
          {assignedHr && (
            <div className="pt-2">
              <h2 className="font-display font-bold text-slate-900 text-base sm:text-lg mb-3">
                Hiring &amp; HR Contact
              </h2>
              <div className="flex items-center gap-4">
                {assignedHr.photo_url ? (
                  <img
                    src={assignedHr.photo_url}
                    alt={assignedHr.name}
                    className="w-14 h-14 rounded-full object-cover shrink-0 bg-slate-200"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#0E746D] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
                    {assignedHr.name
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-display font-bold text-slate-900 text-sm sm:text-base">
                    {assignedHr.name}
                  </p>
                  <p className="text-xs text-[#0E746D] font-semibold">
                    {assignedHr.designation}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <a href={`mailto:${assignedHr.email}`} className="hover:text-[#0E746D] hover:underline">
                      {assignedHr.email}
                    </a>
                    <a href={`tel:${assignedHr.phone.replace(/\s+/g, '')}`} className="hover:text-[#0E746D] hover:underline">
                      {assignedHr.phone}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Apply Form */}
        <div className="bg-white rounded-3xl border border-[#DDEAE7] p-6 sm:p-8 shadow-sm lg:sticky lg:top-24">
          {submittedRef ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#EEF9F7] text-[#0E746D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-xl">
                  Application Received
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Your application for <span className="font-semibold text-slate-900">{job.title}</span> has been submitted to Clinica Cure HR.
                </p>
              </div>
              <div className="inline-block px-4 py-2 rounded-xl bg-[#F6FBFA] border border-[#DDEAE7] text-xs font-bold text-[#0E746D]">
                Reference ID: {submittedRef}
              </div>
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="px-5 py-2.5 rounded-xl bg-[#0E746D] hover:bg-[#0B5C56] text-white font-semibold text-xs sm:text-sm cursor-pointer"
                >
                  Submit Another Application
                </button>
                <Link
                  href="/careers"
                  className="text-xs font-semibold text-slate-600 hover:text-[#0E746D] py-1"
                >
                  Browse More Openings
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="pb-4 border-b border-slate-100">
                <h2 className="font-display font-bold text-slate-900 text-lg sm:text-xl">
                  Apply for this Position
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Submit your details below and our recruitment desk will contact you.
                </p>
              </div>

              {submitError && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={formData.applicant_name}
                      onChange={(e) => setFormData({ ...formData, applicant_name: e.target.value })}
                      placeholder="Your full name"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Highest Qualification *
                    </label>
                    <div className="relative">
                      <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={formData.qualification}
                        onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                        placeholder="e.g., B.Sc Nursing, MBBS"
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Total Experience
                    </label>
                    <input
                      type="text"
                      value={formData.experience_years}
                      onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                      placeholder="e.g., 3 Years"
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current / Last Hospital or Organization
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.current_organization}
                      onChange={(e) => setFormData({ ...formData, current_organization: e.target.value })}
                      placeholder="Hospital or clinic name"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Resume / CV Link (Google Drive / LinkedIn)
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.resume_url}
                      onChange={(e) => setFormData({ ...formData, resume_url: e.target.value })}
                      placeholder="https://drive.google.com/..."
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cover Note / Key Skills
                  </label>
                  <textarea
                    rows={3}
                    value={formData.cover_note}
                    onChange={(e) => setFormData({ ...formData, cover_note: e.target.value })}
                    placeholder="Share your clinical experience, shift availability, or notice period..."
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-200 rounded-xl focus:border-[#0E746D] focus:bg-white resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-5 rounded-xl bg-[#0E746D] hover:bg-[#0B5C56] text-white font-display font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting Application...' : 'Submit Application'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
