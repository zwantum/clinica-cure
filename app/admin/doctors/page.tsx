'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Stethoscope,
  Search,
  Filter,
  Plus,
  ExternalLink,
  Edit3,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  SlidersHorizontal,
  X,
  Trash2,
  RotateCcw,
  Download,
  Upload,
} from 'lucide-react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/StatusBadge'
import { LoadingState } from '../components/LoadingState'
import {
  fetchDoctors,
  saveDoctor,
  toggleDoctorLeave,
  toggleDoctorActive,
  bulkUpdateDoctors,
  moveDoctorToTrash,
  restoreDoctorFromTrash,
  permanentlyDeleteDoctors,
} from '../services/doctors'
import { departments as navDepartments } from '@/config/navigation'
import { DoctorRecord } from '../types'

export default function DoctorsListPage() {
  const [loading, setLoading] = useState(true)
  const [doctors, setDoctors] = useState<DoctorRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [deptFilter, setDeptFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'trash'>('published')
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([])
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [syncingBackup, setSyncingBackup] = useState(false)
  const importInputRef = useRef<HTMLInputElement>(null)
  const [bulkForm, setBulkForm] = useState<{
    visibility: 'unchanged' | 'published' | 'draft'
    duty: 'unchanged' | 'on_duty' | 'on_leave'
    departmentSlug: string
    consultationFee: string
    experienceYears: string
    seniorityBadge: string
  }>({
    visibility: 'unchanged',
    duty: 'unchanged',
    departmentSlug: 'unchanged',
    consultationFee: '',
    experienceYears: '',
    seniorityBadge: '',
  })

  const loadData = async () => {
    setLoading(true)
    const docs = await fetchDoctors()
    setDoctors(docs)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const departments = Array.from(
    new Set(doctors.map((d) => d.department_name).filter((name): name is string => Boolean(name)))
  )

  const nonTrashedDoctors = doctors.filter((d) => !d.is_trashed)
  const publishedCount = nonTrashedDoctors.filter((d) => d.is_active !== false).length
  const draftCount = nonTrashedDoctors.filter((d) => d.is_active === false).length
  const trashCount = doctors.filter((d) => d.is_trashed === true).length

  const filteredDoctors = doctors
    .filter((doc) => {
      const q = searchQuery.toLowerCase()
      const matchesSearch =
        q === '' ||
        (doc.name || '').toLowerCase().includes(q) ||
        (doc.designation || '').toLowerCase().includes(q) ||
        (doc.department_name || '').toLowerCase().includes(q)

      const matchesDept = deptFilter === 'all' || doc.department_name === deptFilter
      const matchesStatus =
        statusFilter === 'trash'
          ? doc.is_trashed === true
          : !doc.is_trashed &&
            (statusFilter === 'all' ||
              (statusFilter === 'published' && doc.is_active !== false) ||
              (statusFilter === 'draft' && doc.is_active === false))

      return matchesSearch && matchesDept && matchesStatus
    })
    .sort((a, b) => {
      // Always keep Published doctors above Draft doctors
      const aPub = a.is_active !== false ? 0 : 1
      const bPub = b.is_active !== false ? 0 : 1
      return aPub - bPub
    })

  const handleToggleLeave = async (slug: string) => {
    await toggleDoctorLeave(slug)
    loadData()
  }

  const handleToggleActive = async (slug: string) => {
    await toggleDoctorActive(slug)
    loadData()
  }

  const handleMoveToTrash = async (slug: string) => {
    await moveDoctorToTrash(slug)
    setSelectedSlugs((prev) => prev.filter((s) => s !== slug))
    loadData()
  }

  const handleRestoreFromTrash = async (slug: string) => {
    await restoreDoctorFromTrash(slug)
    setSelectedSlugs((prev) => prev.filter((s) => s !== slug))
    loadData()
  }

  const handlePermanentDelete = async (slugs: string[]) => {
    if (slugs.length === 0) return
    await permanentlyDeleteDoctors(slugs)
    setSelectedSlugs([])
    loadData()
  }

  const handleExportDoctors = () => {
    if (typeof window === 'undefined') return
    const raw = localStorage.getItem('clinicacure_admin_doctors')
    const dataToExport = raw ? JSON.parse(raw) : doctors
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'clinicacure-doctors-backup.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportDoctors = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSyncingBackup(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!Array.isArray(parsed)) {
        alert('Invalid backup file format.')
        return
      }
      for (const doc of parsed) {
        if (doc?.slug && doc?.name) {
          await saveDoctor(doc)
        }
      }
      await loadData()
      alert(`Successfully synced ${parsed.length} doctor profiles to the database.`)
    } catch {
      alert('Could not import doctors backup. Please check the JSON file.')
    } finally {
      setSyncingBackup(false)
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  const allVisibleSelected =
    filteredDoctors.length > 0 && filteredDoctors.every((d) => selectedSlugs.includes(d.slug))

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredDoctors.map((d) => d.slug))
      setSelectedSlugs((prev) => prev.filter((s) => !visibleSet.has(s)))
    } else {
      const merged = new Set([...selectedSlugs, ...filteredDoctors.map((d) => d.slug)])
      setSelectedSlugs(Array.from(merged))
    }
  }

  const toggleSelectRow = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    )
  }

  const handleQuickBulkAction = async (updates: Partial<DoctorRecord>) => {
    if (selectedSlugs.length === 0) return
    await bulkUpdateDoctors(selectedSlugs, updates)
    setSelectedSlugs([])
    loadData()
  }

  const handleBulkModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedSlugs.length === 0) return

    const updates: Partial<DoctorRecord> = {}
    if (bulkForm.visibility === 'published') updates.is_active = true
    if (bulkForm.visibility === 'draft') updates.is_active = false
    if (bulkForm.duty === 'on_duty') updates.is_on_leave = false
    if (bulkForm.duty === 'on_leave') updates.is_on_leave = true
    if (bulkForm.departmentSlug !== 'unchanged') {
      const matchedDept = navDepartments.find((d) => d.slug === bulkForm.departmentSlug)
      if (matchedDept) {
        updates.department_slug = matchedDept.slug
        updates.department_name = matchedDept.name
      }
    }
    if (bulkForm.consultationFee.trim() !== '') {
      const parsedFee = Number(bulkForm.consultationFee)
      if (!Number.isNaN(parsedFee) && parsedFee >= 0) {
        updates.consultation_fee = parsedFee
      }
    }
    if (bulkForm.experienceYears.trim() !== '') {
      updates.experience_years = bulkForm.experienceYears.trim()
    }
    if (bulkForm.seniorityBadge.trim() !== '') {
      updates.seniority_badge = bulkForm.seniorityBadge.trim()
    }

    if (Object.keys(updates).length > 0) {
      await bulkUpdateDoctors(selectedSlugs, updates)
      loadData()
    }

    setShowBulkModal(false)
    setSelectedSlugs([])
    setBulkForm({
      visibility: 'unchanged',
      duty: 'unchanged',
      departmentSlug: 'unchanged',
      consultationFee: '',
      experienceYears: '',
      seniorityBadge: '',
    })
  }

  if (loading) {
    return <LoadingState message="Loading hospital specialists roster..." />
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Doctors & Availability' }]} />

      <PageHeader
        title="Specialists &amp; Shift Availability Roster"
        description="Manage the hospital's clinical consultants, consultation chamber schedules, and leave exceptions."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportDoctors}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleExportDoctors}
              title="Export doctors & uploaded photos from this browser"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-[#172033] bg-white border border-[#E5EAF0] hover:bg-[#F7F8FA] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5F6B7A]" />
              <span>Export</span>
            </button>
            <button
              type="button"
              disabled={syncingBackup}
              onClick={() => importInputRef.current?.click()}
              title="Import & sync exported doctors JSON to live database"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-[#172033] bg-white border border-[#E5EAF0] hover:bg-[#F7F8FA] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5 text-[#0E746D]" />
              <span>{syncingBackup ? 'Syncing...' : 'Import & Sync'}</span>
            </button>
            <Link
              href="/admin/doctors/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#172033] bg-[#FFCC00] hover:bg-[#E6B800] transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Doctor</span>
            </Link>
          </div>
        }
      />

      {/* Status Tabs: Published (Default), Draft, All Doctors, Trash */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5EAF0] rounded-xl shadow-xs">
          {[
            {
              key: 'published' as const,
              label: 'Published',
              count: publishedCount,
              icon: CheckCircle2,
              activeBadge: 'bg-[#FFCC00] text-[#172033]',
              inactiveIcon: 'text-[#16A34A]',
            },
            {
              key: 'draft' as const,
              label: 'Draft',
              count: draftCount,
              icon: Edit3,
              activeBadge: 'bg-[#FFCC00] text-[#172033]',
              inactiveIcon: 'text-amber-600',
            },
            {
              key: 'all' as const,
              label: 'All Doctors',
              count: nonTrashedDoctors.length,
              icon: Stethoscope,
              activeBadge: 'bg-[#FFCC00] text-[#172033]',
              inactiveIcon: 'text-[#5F6B7A]',
            },
            {
              key: 'trash' as const,
              label: 'Trash',
              count: trashCount,
              icon: Trash2,
              activeBadge: 'bg-rose-500 text-white',
              inactiveIcon: 'text-rose-500',
            },
          ].map((tab) => {
            const isActiveTab = statusFilter === tab.key
            const Icon = tab.icon
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key)
                  setSelectedSlugs([])
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isActiveTab
                    ? 'bg-[#FFCC00] text-[#172033] shadow-xs'
                    : 'text-[#5F6B7A] hover:text-[#172033] hover:bg-[#F7F8FA]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActiveTab ? 'text-[#172033]' : tab.inactiveIcon}`} />
                <span>{tab.label}</span>
                <span
                  className={`min-w-[20px] text-center px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                    isActiveTab ? 'bg-white/85 text-[#172033]' : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white border border-[#E5EAF0] rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#A0AEC0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search specialist by name, designation, or specialty..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5EAF0] rounded-lg focus:outline-hidden focus:border-[#172033] bg-[#F7F8FA]"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="py-2 px-3 text-xs font-medium border border-[#E5EAF0] rounded-lg bg-white text-[#172033] focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Departments ({departments.length})</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedSlugs.length > 0 && (
        <div className="p-3.5 bg-[#FFFDF2] border border-[#FFCC00] text-[#172033] rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-[#FFCC00] text-[#172033] font-bold text-xs">
              {selectedSlugs.length} selected
            </span>
            <span className="text-xs text-[#5F6B7A] font-medium">
              Apply changes to all selected doctor profiles at once
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {statusFilter === 'trash' ? (
              <>
                <button
                  type="button"
                  onClick={() => handleQuickBulkAction({ is_trashed: false })}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePermanentDelete(selectedSlugs)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-red-200 hover:bg-red-100 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Permanently</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleQuickBulkAction({ is_active: false })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  Set Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickBulkAction({ is_active: true })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  Publish
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickBulkAction({ is_on_leave: true })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-red-200 hover:bg-red-100 transition-colors cursor-pointer"
                >
                  Mark Leave
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickBulkAction({ is_on_leave: false })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                >
                  Mark On Duty
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickBulkAction({ is_trashed: true, is_active: false })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white text-[#DC2626] border border-[#E5EAF0] hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Move to Trash</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FFCC00] text-[#172033] hover:bg-[#E6B800] transition-colors cursor-pointer shadow-xs"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Bulk Edit Details...</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setSelectedSlugs([])}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5F6B7A] hover:text-[#172033] hover:bg-white transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Operational Doctors Table */}
      <div className="bg-white border border-[#E5EAF0] rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F8FA] text-[#5F6B7A] border-b border-[#E5EAF0] uppercase font-semibold text-[11px] tracking-wider">
              <tr>
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    aria-label="Select all visible doctors"
                    className="w-4 h-4 rounded border-slate-300 accent-[#0E746D] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 min-w-[220px]">Doctor &amp; Designation</th>
                <th className="py-3 px-4 min-w-[130px]">Department</th>
                <th className="py-3 px-4 min-w-[340px]">Available Days &amp; Time Slots</th>
                <th className="py-3 px-4 min-w-[110px]">Duty Status</th>
                <th className="py-3 px-4 text-right min-w-[110px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {filteredDoctors.map((doc) => (
                <tr
                  key={doc.id}
                  className={`hover:bg-[#F7F8FA] transition-colors ${
                    selectedSlugs.includes(doc.slug) ? 'bg-[#F0FAF7]' : doc.is_active === false ? 'bg-slate-50/70 opacity-85' : ''
                  }`}
                >
                  <td className="py-3.5 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={selectedSlugs.includes(doc.slug)}
                      onChange={() => toggleSelectRow(doc.slug)}
                      aria-label={`Select ${doc.name}`}
                      className="w-4 h-4 rounded border-slate-300 accent-[#0E746D] cursor-pointer"
                    />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-[#D5ECE6] bg-[#E8F5F2] shrink-0 relative shadow-2xs">
                        <img
                          src={
                            doc.profile_image ||
                            (doc.gender === 'Female'
                              ? '/images/doctors/doctor-female.svg'
                              : '/images/doctors/doctor-male.svg')
                          }
                          alt={doc.name}
                          className="w-full h-full object-cover object-top"
                          onError={(e) => {
                            e.currentTarget.src =
                              doc.gender === 'Female'
                                ? '/images/doctors/doctor-female.svg'
                                : '/images/doctors/doctor-male.svg'
                          }}
                        />
                      </div>
                      <div>
                        <span className="font-bold text-[#172033] block text-xs">{doc.name}</span>
                        <span className="text-[11px] text-[#5F6B7A] block">{doc.designation}</span>
                        <span className="text-[10px] text-[#806600] font-medium block">
                          {doc.qualifications?.join(', ')}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-[#172033]">{doc.department_name}</span>
                    <span className="text-[10.5px] text-[#5F6B7A] block">{doc.experience_years} exp</span>
                  </td>
                  <td className="py-3.5 px-4 min-w-[340px]">
                    <div className="space-y-1.5 py-0.5">
                      {doc.schedule_sessions && doc.schedule_sessions.length > 0 ? (
                        doc.schedule_sessions.map((sess, sIdx) => (
                          <div key={sIdx} className="flex items-center gap-1.5 text-[11.5px] whitespace-nowrap">
                            <span className="font-bold text-[#172033]">{sess.day}:</span>
                            <span className="text-[#0E746D] font-mono text-[11px] font-semibold bg-[#EAF7F4] px-2 py-0.5 rounded-md border border-[#C5E8E0]/70 inline-flex items-center">
                              {sess.timings}
                            </span>
                            {sess.status === 'Unavailable' && (
                              <span className="text-[9.5px] font-bold text-[#DC2626] bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                                (Off)
                              </span>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="flex items-center gap-1.5 text-[11.5px] whitespace-nowrap">
                          <span className="font-bold text-[#172033]">Mon – Sat:</span>
                          <span className="text-[#0E746D] font-mono text-[11px] font-semibold bg-[#EAF7F4] px-2 py-0.5 rounded-md border border-[#C5E8E0]/70 inline-flex items-center">
                            10:00 AM – 4:00 PM
                          </span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-1 items-start">
                      {doc.is_on_leave ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626]">
                          On Leave
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DCFCE7] text-[#16A34A]">
                          On Duty
                        </span>
                      )}
                      {doc.is_active === false && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          Draft (Hidden)
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {doc.is_trashed ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRestoreFromTrash(doc.slug)}
                            title="Restore doctor from Trash"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold bg-[#0E746D] text-white hover:bg-[#0B5C56] transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePermanentDelete([doc.slug])}
                            title="Delete permanently"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold bg-[#FEE2E2] text-[#DC2626] hover:bg-[#FECACA] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </>
                      ) : (
                        <>
                          {/* Toggle Published / Draft */}
                          <button
                            type="button"
                            onClick={() => handleToggleActive(doc.slug)}
                            title={doc.is_active === false ? 'Publish doctor to live website' : 'Move doctor to Draft (hide from website)'}
                            className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                              doc.is_active === false
                                ? 'bg-[#0E746D] text-white hover:bg-[#0B5C56]'
                                : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {doc.is_active === false ? 'Publish' : 'Set Draft'}
                          </button>

                          {/* Toggle On Duty / Leave */}
                          <button
                            type="button"
                            onClick={() => handleToggleLeave(doc.slug)}
                            title={doc.is_on_leave ? 'Mark Specialist On Duty' : 'Mark Specialist On Leave'}
                            className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                              doc.is_on_leave
                                ? 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                                : 'bg-[#FEE2E2] text-[#DC2626] hover:bg-[#FECACA]'
                            }`}
                          >
                            {doc.is_on_leave ? 'Mark Active' : 'Mark Leave'}
                          </button>

                          <Link
                            href={`/admin/doctors/${doc.slug}/edit`}
                            title="Edit Profile & Schedule"
                            className="p-1.5 rounded-md border border-[#E5EAF0] text-[#5F6B7A] hover:text-[#172033] hover:bg-[#F7F8FA]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>

                          <Link
                            href={`/doctors/${doc.slug}`}
                            target="_blank"
                            title="View Live Public Profile"
                            className="p-1.5 rounded-md border border-[#E5EAF0] text-[#5F6B7A] hover:text-[#172033] hover:bg-[#F7F8FA]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleMoveToTrash(doc.slug)}
                            title="Move to Trash"
                            className="p-1.5 rounded-md border border-[#E5EAF0] text-[#5F6B7A] hover:text-[#DC2626] hover:border-red-200 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredDoctors.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#5F6B7A]">
                    No doctors found in this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Edit Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5EAF0] shadow-xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5EAF0] flex items-center justify-between bg-[#F7F8FA]">
              <div>
                <h2 className="text-sm font-bold text-[#172033]">
                  Bulk Edit {selectedSlugs.length} Doctor Profile{selectedSlugs.length > 1 ? 's' : ''}
                </h2>
                <p className="text-[11px] text-[#5F6B7A] mt-0.5">
                  Only fields you change below will be updated; blank or &ldquo;Keep existing&rdquo; fields remain untouched.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="p-1.5 rounded-lg text-[#5F6B7A] hover:text-[#172033] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBulkModalSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#172033] mb-1">Visibility Status</label>
                  <select
                    value={bulkForm.visibility}
                    onChange={(e) =>
                      setBulkForm({ ...bulkForm, visibility: e.target.value as 'unchanged' | 'published' | 'draft' })
                    }
                    className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg bg-white text-[#172033] focus:outline-hidden"
                  >
                    <option value="unchanged">— Keep existing —</option>
                    <option value="published">Published (Visible on Website)</option>
                    <option value="draft">Draft (Hidden from Website)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#172033] mb-1">Duty Status</label>
                  <select
                    value={bulkForm.duty}
                    onChange={(e) =>
                      setBulkForm({ ...bulkForm, duty: e.target.value as 'unchanged' | 'on_duty' | 'on_leave' })
                    }
                    className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg bg-white text-[#172033] focus:outline-hidden"
                  >
                    <option value="unchanged">— Keep existing —</option>
                    <option value="on_duty">On Duty</option>
                    <option value="on_leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#172033] mb-1">Primary Department</label>
                <select
                  value={bulkForm.departmentSlug}
                  onChange={(e) => setBulkForm({ ...bulkForm, departmentSlug: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg bg-white text-[#172033] focus:outline-hidden"
                >
                  <option value="unchanged">— Keep existing —</option>
                  {navDepartments.map((dept) => (
                    <option key={dept.slug} value={dept.slug}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#172033] mb-1">Consultation Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Leave blank to keep existing"
                    value={bulkForm.consultationFee}
                    onChange={(e) => setBulkForm({ ...bulkForm, consultationFee: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#172033] mb-1">Experience Label</label>
                  <input
                    type="text"
                    placeholder="e.g. 10+ Years (optional)"
                    value={bulkForm.experienceYears}
                    onChange={(e) => setBulkForm({ ...bulkForm, experienceYears: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#172033] mb-1">Seniority Badge</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Consultant (optional)"
                  value={bulkForm.seniorityBadge}
                  onChange={(e) => setBulkForm({ ...bulkForm, seniorityBadge: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-[#E5EAF0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#5F6B7A] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold text-[#172033] bg-[#FFCC00] hover:bg-[#E6B800] transition-colors cursor-pointer shadow-xs"
                >
                  Apply to {selectedSlugs.length} Doctor{selectedSlugs.length > 1 ? 's' : ''}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
