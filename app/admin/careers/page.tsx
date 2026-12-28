'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Briefcase,
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Users,
  CheckCircle2,
  X,
  Eye,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Building2,
  UserCheck,
} from 'lucide-react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { PageHeader } from '../components/PageHeader'
import { LoadingState } from '../components/LoadingState'
import { EmptyState } from '../components/EmptyState'
import { ConfirmDialog } from '../components/ConfirmDialog'
import {
  fetchJobs,
  getCachedJobs,
  createJob,
  updateJob,
  deleteJob,
  fetchJobApplications,
  getCachedJobApplications,
  updateJobApplicationStatus,
  fetchCareerMeta,
  getCachedCareerMeta,
  addCareerDepartment,
  deleteCareerDepartment,
  saveHrContact,
  deleteHrContact,
} from '../services/careers'
import { SEED_CAREER_DEPARTMENTS, SEED_HR_CONTACTS } from '@/config/careers'
import { JobOpeningRecord, JobApplicationRecord, HrContactRecord } from '../types'

export default function AdminCareersPage() {
  const [activeTab, setActiveTab] = useState<'jobs' | 'applications' | 'settings'>('jobs')
  const [loading, setLoading] = useState(true)
  const [jobs, setJobs] = useState<JobOpeningRecord[]>([])
  const [applications, setApplications] = useState<JobApplicationRecord[]>([])
  const [departments, setDepartments] = useState<string[]>(SEED_CAREER_DEPARTMENTS)
  const [hrContacts, setHrContacts] = useState<HrContactRecord[]>(SEED_HR_CONTACTS)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Job Modal State
  const [isJobModalOpen, setIsJobModalOpen] = useState(false)
  const [editingJob, setEditingJob] = useState<JobOpeningRecord | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [inlineNewDept, setInlineNewDept] = useState('')
  const [showInlineDeptInput, setShowInlineDeptInput] = useState(false)

  const [jobForm, setJobForm] = useState({
    title: '',
    department: SEED_CAREER_DEPARTMENTS[0],
    employment_type: 'Full-Time' as JobOpeningRecord['employment_type'],
    work_mode: 'On-Site' as NonNullable<JobOpeningRecord['work_mode']>,
    experience: '1–3 Years',
    location: 'Bariatu, Ranchi',
    salary_range: '',
    qualification: '',
    summary: '',
    responsibilitiesText: '',
    requirementsText: '',
    hr_contact_id: SEED_HR_CONTACTS[0].id,
    is_active: true,
  })

  // Department & HR Management State
  const [newDeptName, setNewDeptName] = useState('')
  const [isHrModalOpen, setIsHrModalOpen] = useState(false)
  const [hrForm, setHrForm] = useState({
    id: '',
    name: '',
    designation: 'HR & Talent Acquisition • Clinica Cure Hospital',
    email: 'clinicacure2022@gmail.com',
    phone: '+91 92633 97076',
    photo_url: '',
  })

  // Delete Confirm State
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null)

  // Application Detail Modal
  const [viewingApp, setViewingApp] = useState<JobApplicationRecord | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const loadData = async (isInitial = false) => {
    let hasCached = false
    if (isInitial) {
      const cachedJobs = getCachedJobs()
      const cachedApps = getCachedJobApplications()
      const cachedMeta = getCachedCareerMeta()
      if (cachedJobs) {
        setJobs(cachedJobs)
        if (cachedApps) setApplications(cachedApps)
        if (cachedMeta.departments) setDepartments(cachedMeta.departments)
        if (cachedMeta.hrContacts) setHrContacts(cachedMeta.hrContacts)
        hasCached = true
        setLoading(false)
      } else {
        setLoading(true)
      }
    }

    try {
      const [jobsData, appsData, metaData] = await Promise.all([
        fetchJobs(false),
        fetchJobApplications(),
        fetchCareerMeta(),
      ])
      setJobs(jobsData)
      setApplications(appsData)
      setDepartments(metaData.departments)
      setHrContacts(metaData.hrContacts)
    } finally {
      if (!hasCached) setLoading(false)
    }
  }

  useEffect(() => {
    loadData(true)
    const onUpdate = () => loadData(false)
    window.addEventListener('clinicacure_careers_updated', onUpdate)
    return () => window.removeEventListener('clinicacure_careers_updated', onUpdate)
  }, [])

  const openAddJobModal = () => {
    setEditingJob(null)
    setShowInlineDeptInput(false)
    setInlineNewDept('')
    setJobForm({
      title: '',
      department: departments[0] || SEED_CAREER_DEPARTMENTS[0],
      employment_type: 'Full-Time',
      work_mode: 'On-Site',
      experience: '1–3 Years',
      location: 'Bariatu, Ranchi',
      salary_range: '',
      qualification: '',
      summary: '',
      responsibilitiesText: '',
      requirementsText: '',
      hr_contact_id: hrContacts[0]?.id || SEED_HR_CONTACTS[0].id,
      is_active: true,
    })
    setIsJobModalOpen(true)
  }

  const openEditJobModal = (job: JobOpeningRecord) => {
    setEditingJob(job)
    setShowInlineDeptInput(false)
    setInlineNewDept('')
    setJobForm({
      title: job.title,
      department: job.department,
      employment_type: job.employment_type,
      work_mode: job.work_mode || 'On-Site',
      experience: job.experience,
      location: job.location,
      salary_range: job.salary_range || '',
      qualification: job.qualification,
      summary: job.summary,
      responsibilitiesText: (job.responsibilities || []).join('\n'),
      requirementsText: (job.requirements || []).join('\n'),
      hr_contact_id: job.hr_contact_id || hrContacts[0]?.id || SEED_HR_CONTACTS[0].id,
      is_active: job.is_active,
    })
    setIsJobModalOpen(true)
  }

  const handleAddInlineDepartment = async () => {
    const clean = inlineNewDept.trim()
    if (!clean) return
    const updated = await addCareerDepartment(clean)
    setDepartments(updated)
    setJobForm((prev) => ({ ...prev, department: clean }))
    setInlineNewDept('')
    setShowInlineDeptInput(false)
    showToast(`Department "${clean}" added`)
  }

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!jobForm.title.trim()) return

    setIsSaving(true)
    try {
      const responsibilities = jobForm.responsibilitiesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
      const requirements = jobForm.requirementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)

      const payload = {
        title: jobForm.title.trim(),
        department: jobForm.department,
        employment_type: jobForm.employment_type,
        work_mode: jobForm.work_mode,
        experience: jobForm.experience.trim() || '1–3 Years',
        location: jobForm.location.trim() || 'Bariatu, Ranchi',
        salary_range: jobForm.salary_range.trim(),
        qualification: jobForm.qualification.trim() || 'Relevant Degree / Diploma',
        summary: jobForm.summary.trim(),
        responsibilities,
        requirements,
        hr_contact_id: jobForm.hr_contact_id,
        is_active: jobForm.is_active,
      }

      if (editingJob) {
        await updateJob(editingJob.id, payload)
        showToast('Job opening updated successfully')
      } else {
        await createJob(payload)
        showToast('New job opening published')
      }

      setIsJobModalOpen(false)
      loadData(false)
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleJobActive = async (job: JobOpeningRecord) => {
    await updateJob(job.id, { is_active: !job.is_active })
    showToast(job.is_active ? 'Job marked as Closed' : 'Job marked as Active')
    loadData(false)
  }

  const handleConfirmDelete = async () => {
    if (!deletingJobId) return
    await deleteJob(deletingJobId)
    setDeletingJobId(null)
    showToast('Job opening deleted')
    loadData(false)
  }

  const handleApplicationStatus = async (id: string, status: JobApplicationRecord['status']) => {
    await updateJobApplicationStatus(id, status)
    showToast(`Application marked as ${status}`)
    loadData(false)
  }

  const handleAddDepartmentFromTab = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDeptName.trim()) return
    const updated = await addCareerDepartment(newDeptName.trim())
    setDepartments(updated)
    setNewDeptName('')
    showToast('Career department added')
  }

  const handleDeleteDepartment = async (name: string) => {
    const updated = await deleteCareerDepartment(name)
    setDepartments(updated)
    showToast('Career department removed')
  }

  const openAddHrModal = () => {
    setHrForm({
      id: '',
      name: '',
      designation: 'HR & Talent Acquisition • Clinica Cure Hospital',
      email: 'clinicacure2022@gmail.com',
      phone: '+91 92633 97076',
      photo_url: '',
    })
    setIsHrModalOpen(true)
  }

  const openEditHrModal = (hr: HrContactRecord) => {
    setHrForm({
      id: hr.id,
      name: hr.name,
      designation: hr.designation,
      email: hr.email,
      phone: hr.phone,
      photo_url: hr.photo_url || '',
    })
    setIsHrModalOpen(true)
  }

  const handleSaveHr = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hrForm.name.trim() || !hrForm.email.trim()) return
    const updated = await saveHrContact({
      id: hrForm.id || undefined,
      name: hrForm.name.trim(),
      designation: hrForm.designation.trim() || 'HR & Talent Acquisition',
      email: hrForm.email.trim(),
      phone: hrForm.phone.trim() || '+91 92633 97076',
      photo_url: hrForm.photo_url.trim(),
    })
    setHrContacts(updated)
    setIsHrModalOpen(false)
    showToast(hrForm.id ? 'HR contact updated' : 'HR contact added')
  }

  const handleDeleteHr = async (id: string) => {
    const updated = await deleteHrContact(id)
    setHrContacts(updated)
    showToast('HR contact removed')
  }

  const filteredJobs = jobs.filter((job) => {
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.department.toLowerCase().includes(q) ||
      job.qualification.toLowerCase().includes(q)
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && job.is_active) ||
      (statusFilter === 'closed' && !job.is_active)
    return matchesSearch && matchesStatus
  })

  const filteredApplications = applications.filter((app) => {
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      !q ||
      app.applicant_name.toLowerCase().includes(q) ||
      app.job_title.toLowerCase().includes(q) ||
      app.phone.includes(q) ||
      app.reference_no.toLowerCase().includes(q)
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return <LoadingState message="Loading hospital careers & recruitment desk..." />
  }

  const activeJobsCount = jobs.filter((j) => j.is_active).length
  const newAppsCount = applications.filter((a) => a.status === 'new').length

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Careers & Recruitment' }]} />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#172033] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FFCC00]" />
          <span>{toast}</span>
        </div>
      )}

      <PageHeader
        title="Careers &amp; Recruitment Desk"
        description="Manage job openings, career departments, HR contacts, and candidate applications (with instant email alerts)."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/careers"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#172033] bg-white border border-[#E5EAF0] hover:bg-[#F7F8FA] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#5F6B7A]" />
              <span>View Public Page</span>
            </Link>
            <button
              type="button"
              onClick={() => loadData(false)}
              className="p-2 rounded-lg bg-white border border-[#E5EAF0] hover:bg-[#F7F8FA] text-[#5F6B7A] cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={openAddJobModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-[#172033] bg-[#FFCC00] hover:bg-[#E6B800] transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Post New Job</span>
            </button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 bg-white border border-[#E5EAF0] rounded-xl shadow-xs">
          <span className="text-xs font-semibold text-[#5F6B7A]">Total Job Listings</span>
          <span className="text-2xl font-bold text-[#172033] block mt-1">{jobs.length}</span>
        </div>
        <div className="p-4 bg-white border border-[#E5EAF0] rounded-xl shadow-xs">
          <span className="text-xs font-semibold text-[#16A34A]">Active Vacancies</span>
          <span className="text-2xl font-bold text-[#16A34A] block mt-1">{activeJobsCount}</span>
        </div>
        <div className="p-4 bg-white border border-[#E5EAF0] rounded-xl shadow-xs">
          <span className="text-xs font-semibold text-[#5F6B7A]">Total Applications</span>
          <span className="text-2xl font-bold text-[#172033] block mt-1">{applications.length}</span>
        </div>
        <div className="p-4 bg-white border border-[#E5EAF0] rounded-xl shadow-xs">
          <span className="text-xs font-semibold text-[#D97706]">New / Unreviewed</span>
          <span className="text-2xl font-bold text-[#D97706] block mt-1">{newAppsCount}</span>
        </div>
      </div>

      {/* Tabs + Search Bar */}
      <div className="bg-white border border-[#E5EAF0] rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('jobs')
              setStatusFilter('all')
              setSearchQuery('')
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'jobs'
                ? 'bg-[#172033] text-white'
                : 'bg-[#F7F8FA] text-[#5F6B7A] hover:text-[#172033]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Job Openings ({jobs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('applications')
              setStatusFilter('all')
              setSearchQuery('')
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'applications'
                ? 'bg-[#172033] text-white'
                : 'bg-[#F7F8FA] text-[#5F6B7A] hover:text-[#172033]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Candidate Applications ({applications.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#172033] text-white'
                : 'bg-[#F7F8FA] text-[#5F6B7A] hover:text-[#172033]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Departments &amp; HR Contacts</span>
          </button>
        </div>

        {activeTab !== 'settings' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#A0AEC0] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'jobs'
                    ? 'Search job title, department...'
                    : 'Search candidate, phone, role...'
                }
                className="pl-9 pr-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA] w-full sm:w-64 focus:outline-hidden"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 px-3 text-xs font-medium border border-[#E5EAF0] rounded-lg bg-white text-[#172033] cursor-pointer"
            >
              {activeTab === 'jobs' ? (
                <>
                  <option value="all">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="closed">Closed Only</option>
                </>
              ) : (
                <>
                  <option value="all">All Applications</option>
                  <option value="new">New</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interview">Interview</option>
                  <option value="hired">Hired</option>
                  <option value="rejected">Rejected</option>
                </>
              )}
            </select>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'jobs' ? (
        filteredJobs.length === 0 ? (
          <EmptyState
            title="No Job Openings Found"
            description="Post a new hospital vacancy or adjust your search filters."
          />
        ) : (
          <div className="bg-white border border-[#E5EAF0] rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F8FA] text-[#5F6B7A] border-b border-[#E5EAF0] uppercase font-semibold text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Role &amp; Qualification</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Type, Mode &amp; Salary</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF0]">
                  {filteredJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-[#F7F8FA]/60">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#172033] text-xs sm:text-sm">{job.title}</div>
                        <div className="text-[11px] text-[#5F6B7A] mt-0.5">{job.qualification}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-[#EEF9F7] text-[#0E746D] font-semibold text-[11px]">
                          {job.department}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#5F6B7A]">
                        <div className="font-semibold text-[#172033]">
                          {job.employment_type} • {job.work_mode || 'On-Site'}
                        </div>
                        <div className="text-[11px]">
                          {job.experience} • {job.salary_range?.trim() ? job.salary_range : 'Not Disclosed'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleJobActive(job)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                            job.is_active
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {job.is_active ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                          <span>{job.is_active ? 'Active' : 'Closed'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/careers/${job.slug || job.id}`}
                            target="_blank"
                            className="p-1.5 rounded-lg border border-[#E5EAF0] hover:bg-[#F7F8FA] text-[#5F6B7A]"
                            title="Preview Single Page"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditJobModal(job)}
                            className="p-1.5 rounded-lg border border-[#E5EAF0] hover:bg-[#F7F8FA] text-[#172033] cursor-pointer"
                            title="Edit Job"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingJobId(job.id)}
                            className="p-1.5 rounded-lg border border-[#FECACA] hover:bg-[#FEE2E2] text-[#DC2626] cursor-pointer"
                            title="Delete Job"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : activeTab === 'applications' ? (
        filteredApplications.length === 0 ? (
          <EmptyState
            title="No Candidate Applications Yet"
            description="Applications submitted from the public /careers page will appear here."
          />
        ) : (
          <div className="bg-white border border-[#E5EAF0] rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F8FA] text-[#5F6B7A] border-b border-[#E5EAF0] uppercase font-semibold text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ref &amp; Applicant</th>
                    <th className="py-3 px-4">Applied Role</th>
                    <th className="py-3 px-4">Qualification &amp; Exp</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF0]">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-[#F7F8FA]/60">
                      <td className="py-3.5 px-4">
                        <div className="text-[10px] font-bold text-[#0E746D]">{app.reference_no}</div>
                        <div className="font-bold text-[#172033] text-xs sm:text-sm">{app.applicant_name}</div>
                        <div className="text-[11px] text-[#5F6B7A]">{app.phone} • {app.email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#172033]">{app.job_title}</div>
                        <div className="text-[11px] text-[#5F6B7A]">{app.department}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[#5F6B7A]">
                        <div className="font-medium text-[#172033]">{app.qualification}</div>
                        <div className="text-[11px]">Exp: {app.experience_years}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={app.status}
                          onChange={(e) =>
                            handleApplicationStatus(app.id, e.target.value as JobApplicationRecord['status'])
                          }
                          className="px-2.5 py-1 rounded-lg border border-[#E5EAF0] bg-white text-xs font-semibold text-[#172033] cursor-pointer"
                        >
                          <option value="new">New</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="interview">Interview</option>
                          <option value="hired">Hired</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setViewingApp(app)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF0] hover:bg-[#F7F8FA] text-[#172033] font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* Departments & HR Contacts Manager Tab */
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Career Departments Manager */}
          <div className="bg-white border border-[#E5EAF0] rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0E746D]" />
              <h2 className="font-bold text-sm text-[#172033]">Career Departments</h2>
            </div>

            <form onSubmit={handleAddDepartmentFromTab} className="flex gap-2">
              <input
                type="text"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="Add new career department..."
                className="flex-1 px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#FFCC00] hover:bg-[#E6B800] text-[#172033] text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </form>

            <div className="divide-y divide-[#E5EAF0] border border-[#E5EAF0] rounded-lg">
              {departments.map((dept) => (
                <div key={dept} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-[#172033]">{dept}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteDepartment(dept)}
                    className="text-red-600 hover:underline text-[11px] font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* HR Contacts Manager */}
          <div className="bg-white border border-[#E5EAF0] rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#0E746D]" />
                <h2 className="font-bold text-sm text-[#172033]">HR / Hiring Contacts</h2>
              </div>
              <button
                type="button"
                onClick={openAddHrModal}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFCC00] hover:bg-[#E6B800] text-[#172033] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add HR</span>
              </button>
            </div>

            <div className="space-y-3">
              {hrContacts.map((hr) => (
                <div
                  key={hr.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E5EAF0] bg-[#F7F8FA]/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {hr.photo_url ? (
                      <img
                        src={hr.photo_url}
                        alt={hr.name}
                        className="w-11 h-11 rounded-full object-cover shrink-0 bg-slate-200"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#0E746D] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {hr.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-[#172033] truncate">{hr.name}</div>
                      <div className="text-[11px] text-[#0E746D] truncate">{hr.designation}</div>
                      <div className="text-[11px] text-[#5F6B7A] truncate">
                        {hr.email} • {hr.phone}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditHrModal(hr)}
                      className="p-1.5 rounded-lg border border-[#E5EAF0] bg-white hover:bg-[#F7F8FA] text-[#172033] cursor-pointer"
                      title="Edit HR"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {hrContacts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteHr(hr.id)}
                        className="p-1.5 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEE2E2] text-[#DC2626] cursor-pointer"
                        title="Delete HR"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Post / Edit Job Modal */}
      {isJobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-[#E5EAF0] my-8 relative">
            <button
              type="button"
              onClick={() => setIsJobModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-base font-bold text-[#172033]">
              {editingJob ? 'Edit Job Opening' : 'Post New Job Opening'}
            </h2>
            <p className="text-xs text-[#5F6B7A] mt-0.5">
              Changes appear immediately on /careers and /careers/[id].
            </p>

            <form onSubmit={handleSaveJob} className="mt-4 space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Job Title *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.title}
                    onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                    placeholder="e.g., ICU Staff Nurse"
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172033]">Department *</label>
                    <button
                      type="button"
                      onClick={() => setShowInlineDeptInput(!showInlineDeptInput)}
                      className="text-[11px] font-bold text-[#0E746D] hover:underline cursor-pointer"
                    >
                      {showInlineDeptInput ? 'Cancel' : '+ Add Dept'}
                    </button>
                  </div>
                  {showInlineDeptInput ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={inlineNewDept}
                        onChange={(e) => setInlineNewDept(e.target.value)}
                        placeholder="New department name"
                        className="flex-1 px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                      />
                      <button
                        type="button"
                        onClick={handleAddInlineDepartment}
                        className="px-3 py-2 rounded-lg bg-[#0E746D] text-white text-xs font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <select
                      value={jobForm.department}
                      onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Employment Type</label>
                  <select
                    value={jobForm.employment_type}
                    onChange={(e) =>
                      setJobForm({
                        ...jobForm,
                        employment_type: e.target.value as JobOpeningRecord['employment_type'],
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Contract">Contract</option>
                    <option value="On-Call">On-Call</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Work Mode</label>
                  <select
                    value={jobForm.work_mode}
                    onChange={(e) =>
                      setJobForm({
                        ...jobForm,
                        work_mode: e.target.value as NonNullable<JobOpeningRecord['work_mode']>,
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  >
                    <option value="On-Site">On-Site</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Experience Required</label>
                  <input
                    type="text"
                    value={jobForm.experience}
                    onChange={(e) => setJobForm({ ...jobForm, experience: e.target.value })}
                    placeholder="2–5 Years"
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Location</label>
                  <input
                    type="text"
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    placeholder="Bariatu, Ranchi"
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Salary (optional)
                  </label>
                  <input
                    type="text"
                    value={jobForm.salary_range}
                    onChange={(e) => setJobForm({ ...jobForm, salary_range: e.target.value })}
                    placeholder='Leave blank for "Not Disclosed"'
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Qualification *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.qualification}
                    onChange={(e) => setJobForm({ ...jobForm, qualification: e.target.value })}
                    placeholder="e.g., B.Sc. Nursing / GNM"
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172033]">Hiring HR Contact</label>
                    <button
                      type="button"
                      onClick={openAddHrModal}
                      className="text-[11px] font-bold text-[#0E746D] hover:underline cursor-pointer"
                    >
                      + Add HR
                    </button>
                  </div>
                  <select
                    value={jobForm.hr_contact_id}
                    onChange={(e) => setJobForm({ ...jobForm, hr_contact_id: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  >
                    {hrContacts.map((hr) => (
                      <option key={hr.id} value={hr.id}>
                        {hr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">About This Role *</label>
                <textarea
                  rows={2}
                  required
                  value={jobForm.summary}
                  onChange={(e) => setJobForm({ ...jobForm, summary: e.target.value })}
                  placeholder="Brief overview of the role..."
                  className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Key Responsibilities (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={jobForm.responsibilitiesText}
                    onChange={(e) => setJobForm({ ...jobForm, responsibilitiesText: e.target.value })}
                    placeholder="Monitor ICU vitals&#10;Assist physicians during rounds"
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Qualifications &amp; Requirements (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={jobForm.requirementsText}
                    onChange={(e) => setJobForm({ ...jobForm, requirementsText: e.target.value })}
                    placeholder="Valid JNC registration&#10;2+ years ICU experience"
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#172033] cursor-pointer">
                <input
                  type="checkbox"
                  checked={jobForm.is_active}
                  onChange={(e) => setJobForm({ ...jobForm, is_active: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <span>Publish immediately (Active on /careers)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsJobModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5EAF0] text-xs font-semibold text-[#5F6B7A] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-lg bg-[#FFCC00] hover:bg-[#E6B800] text-[#172033] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : editingJob ? 'Save Changes' : 'Publish Job'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit HR Contact Modal */}
      {isHrModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#E5EAF0] relative">
            <button
              type="button"
              onClick={() => setIsHrModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-bold text-[#172033]">
              {hrForm.id ? 'Edit HR Contact' : 'Add HR Contact'}
            </h3>
            <form onSubmit={handleSaveHr} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={hrForm.name}
                  onChange={(e) => setHrForm({ ...hrForm, name: e.target.value })}
                  placeholder="e.g., Priya Sharma"
                  className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">Designation *</label>
                <input
                  type="text"
                  required
                  value={hrForm.designation}
                  onChange={(e) => setHrForm({ ...hrForm, designation: e.target.value })}
                  placeholder="HR & Talent Acquisition • Clinica Cure Hospital"
                  className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={hrForm.email}
                    onChange={(e) => setHrForm({ ...hrForm, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={hrForm.phone}
                    onChange={(e) => setHrForm({ ...hrForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">Photo URL (optional)</label>
                <input
                  type="text"
                  value={hrForm.photo_url}
                  onChange={(e) => setHrForm({ ...hrForm, photo_url: e.target.value })}
                  placeholder="https://... or /images/..."
                  className="w-full px-3 py-2 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsHrModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5EAF0] text-xs font-semibold text-[#5F6B7A] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#FFCC00] hover:bg-[#E6B800] text-[#172033] text-xs font-bold cursor-pointer"
                >
                  Save HR Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Candidate Application Detail Modal */}
      {viewingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#E5EAF0] relative">
            <button
              type="button"
              onClick={() => setViewingApp(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-bold text-[#0E746D]">{viewingApp.reference_no}</span>
            <h3 className="text-base font-bold text-[#172033] mt-0.5">{viewingApp.applicant_name}</h3>
            <p className="text-xs text-[#5F6B7A]">
              Applied for <span className="font-semibold text-[#172033]">{viewingApp.job_title}</span> ({viewingApp.department})
            </p>

            <div className="mt-4 space-y-2 text-xs bg-[#F7F8FA] p-4 rounded-xl border border-[#E5EAF0]">
              <div><span className="font-semibold text-[#5F6B7A]">Phone:</span> {viewingApp.phone}</div>
              <div><span className="font-semibold text-[#5F6B7A]">Email:</span> {viewingApp.email}</div>
              <div><span className="font-semibold text-[#5F6B7A]">Qualification:</span> {viewingApp.qualification}</div>
              <div><span className="font-semibold text-[#5F6B7A]">Experience:</span> {viewingApp.experience_years}</div>
              {viewingApp.current_organization && (
                <div><span className="font-semibold text-[#5F6B7A]">Current Hospital:</span> {viewingApp.current_organization}</div>
              )}
              {viewingApp.resume_url && (
                <div><span className="font-semibold text-[#5F6B7A]">Resume / CV:</span> {viewingApp.resume_url}</div>
              )}
              {viewingApp.cover_note && (
                <div className="pt-2 border-t border-[#E5EAF0]">
                  <span className="font-semibold text-[#5F6B7A] block mb-1">Cover Note:</span>
                  <p className="text-[#172033] leading-relaxed">{viewingApp.cover_note}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingJobId)}
        title="Delete Job Opening"
        message="Are you sure you want to delete this job posting? Candidates will no longer see it on the Careers page."
        confirmText="Delete Job"
        isDestructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingJobId(null)}
      />
    </div>
  )
}
