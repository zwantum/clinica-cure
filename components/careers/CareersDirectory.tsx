'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  Search,
  ChevronRight,
  ChevronDown,
  Briefcase,
  Building2,
  MapPin,
  Clock,
} from 'lucide-react'
import { JobOpeningRecord } from '@/app/admin/types'
import { slugifyJobTitle } from '@/config/careers'
import { siteConfig } from '@/config/site'

interface CareersDirectoryProps {
  initialJobs: JobOpeningRecord[]
}

export default function CareersDirectory({ initialJobs }: CareersDirectoryProps) {
  const [jobs, setJobs] = useState<JobOpeningRecord[]>(initialJobs)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDept, setSelectedDept] = useState('All')
  const [selectedType, setSelectedType] = useState('All')

  // Sync latest jobs posted/updated from admin dashboard
  useEffect(() => {
    let active = true
    const loadLatestJobs = async () => {
      try {
        const res = await fetch('/api/careers/jobs?activeOnly=true', { cache: 'no-store' })
        if (res.ok) {
          const data = await res.json()
          if (active && Array.isArray(data?.jobs)) {
            setJobs(data.jobs)
          }
        }
      } catch {
        // Keep initialJobs
      }
    }

    loadLatestJobs()
    window.addEventListener('clinicacure_careers_updated', loadLatestJobs)
    return () => {
      active = false
      window.removeEventListener('clinicacure_careers_updated', loadLatestJobs)
    }
  }, [])

  const departments = useMemo(() => {
    const depts = Array.from(new Set(jobs.map((j) => j.department).filter(Boolean)))
    return ['All', ...depts]
  }, [jobs])

  const employmentTypes = ['All', 'Full-Time', 'Part-Time', 'Contract', 'On-Call']

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const q = searchQuery.trim().toLowerCase()
      const matchesSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.qualification.toLowerCase().includes(q) ||
        job.summary.toLowerCase().includes(q)

      const matchesDept = selectedDept === 'All' || job.department === selectedDept
      const matchesType = selectedType === 'All' || job.employment_type === selectedType

      return matchesSearch && matchesDept && matchesType
    })
  }, [jobs, searchQuery, selectedDept, selectedType])

  return (
    <section className="py-10 sm:py-14 bg-[#F6FBFA]">
      <div className="max-w-[1180px] mx-auto px-4 md:px-8">
        {/* Heading */}
        <div className="mb-6">
          <h2 className="font-display font-bold text-slate-900 text-2xl sm:text-3xl tracking-tight">
            {filteredJobs.length} Open {filteredJobs.length === 1 ? 'Position' : 'Positions'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Find a role where your passion meets purpose
          </p>
        </div>

        {/* Search & Dropdown Filters Row */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center mb-8">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search roles..."
              className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-[#DDEAE7] rounded-full text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0E746D] shadow-2xs"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <div className="relative">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                aria-label="Filter by department"
                className="appearance-none pl-4 pr-9 py-2.5 text-xs sm:text-sm font-medium bg-white border border-[#DDEAE7] rounded-full text-slate-700 focus:outline-hidden focus:border-[#0E746D] cursor-pointer shadow-2xs"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept === 'All' ? 'All departments' : dept}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="relative">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                aria-label="Filter by job type"
                className="appearance-none pl-4 pr-9 py-2.5 text-xs sm:text-sm font-medium bg-white border border-[#DDEAE7] rounded-full text-slate-700 focus:outline-hidden focus:border-[#0E746D] cursor-pointer shadow-2xs"
              >
                {employmentTypes.map((type) => (
                  <option key={type} value={type}>
                    {type === 'All' ? 'All job types' : type}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {/* Flat Job Listings */}
        {filteredJobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DDEAE7] p-10 text-center shadow-2xs">
            <Briefcase className="w-10 h-10 text-[#26B09A] mx-auto mb-3" strokeWidth={1.6} />
            <h3 className="font-display font-bold text-slate-900 text-lg">
              No Matching Positions Found
            </h3>
            <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
              Try clearing your search filters, or send your resume directly to{' '}
              <a href={`mailto:${siteConfig.email}`} className="text-[#0E746D] font-semibold hover:underline">
                {siteConfig.email}
              </a>
              .
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedDept('All')
                setSelectedType('All')
              }}
              className="mt-4 px-5 py-2 rounded-full bg-[#0E746D] text-white text-xs font-semibold hover:bg-[#0B5C56] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredJobs.map((job) => (
              <Link
                key={job.id}
                href={`/careers/${job.slug || slugifyJobTitle(job.title) || job.id}`}
                className="group flex items-center justify-between gap-4 bg-white border border-[#DDEAE7] hover:border-[#26B09A] rounded-2xl px-5 sm:px-6 py-4 sm:py-5 shadow-[0_1px_4px_rgba(18,48,44,0.03)] hover:shadow-md transition-all"
              >
                <div className="min-w-0">
                  <h3 className="font-display font-semibold text-slate-900 group-hover:text-[#0E746D] text-base sm:text-[17px] leading-snug transition-colors">
                    {job.title}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-[13px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#0E746D]" strokeWidth={1.8} />
                      <span>{job.department}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#0E746D]" strokeWidth={1.8} />
                      <span>{job.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0E746D]" strokeWidth={1.8} />
                      <span>{job.employment_type}</span>
                    </span>
                  </div>
                </div>

                <span className="w-8 h-8 rounded-full border border-slate-200 group-hover:border-[#0E746D] group-hover:bg-[#0E746D] text-slate-400 group-hover:text-white flex items-center justify-center shrink-0 transition-all">
                  <ChevronRight className="w-4 h-4" strokeWidth={2} />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
