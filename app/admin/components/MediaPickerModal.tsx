'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  Search,
  Upload,
  Image as ImageIcon,
  Check,
  Loader2,
  FolderOpen,
  RefreshCw,
} from 'lucide-react'
import { compressUploadedImage } from '@/lib/compressImage'

export interface MediaItem {
  name: string
  path: string
  folder: string
  publicUrl: string
  size: number
  contentType: string
  createdAt: string
  updatedAt: string
}

interface MediaPickerModalProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (url: string) => void
  defaultFolder?: 'doctors' | 'departments' | 'careers' | 'general'
  currentUrl?: string
  title?: string
}

const FOLDERS = [
  { key: 'all', label: 'All Media' },
  { key: 'doctors', label: 'Doctors' },
  { key: 'departments', label: 'Departments' },
  { key: 'careers', label: 'Careers' },
  { key: 'general', label: 'General' },
]

export function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  defaultFolder = 'doctors',
  currentUrl = '',
  title = 'Select or Upload Media',
}: MediaPickerModalProps) {
  const [activeTab, setActiveTab] = useState<'library' | 'upload'>('library')
  const [folder, setFolder] = useState<string>(defaultFolder)
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedUrl, setSelectedUrl] = useState(currentUrl)
  const [uploadFolder, setUploadFolder] = useState<string>(defaultFolder)
  const [errorMsg, setErrorMsg] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setSelectedUrl(currentUrl)
      setFolder(defaultFolder)
      setUploadFolder(defaultFolder)
      setErrorMsg('')
      loadMedia('all')
    }
  }, [isOpen, currentUrl, defaultFolder])

  const loadMedia = async (targetFolder = folder) => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await fetch(`/api/media?folder=${encodeURIComponent(targetFolder)}`, {
        cache: 'no-store',
      })
      const json = await res.json()
      if (json?.success && Array.isArray(json.items)) {
        setItems(json.items)
      } else {
        setErrorMsg(json?.error || 'Could not load media library.')
      }
    } catch {
      setErrorMsg('Failed to connect to media library.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (file: File) => {
    setUploading(true)
    setErrorMsg('')
    try {
      const compressedDataUrl = await compressUploadedImage(
        file,
        uploadFolder === 'doctors' ? 800 : 1200,
        uploadFolder === 'doctors' ? 1000 : 900,
        0.85
      )

      const baseName = file.name.replace(/\.[^/.]+$/, '') || 'image'
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl: compressedDataUrl,
          fileName: `${baseName}.webp`,
          folder: uploadFolder,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json?.success || !json?.item?.publicUrl) {
        setErrorMsg(json?.error || 'Upload failed. Check Supabase connection.')
        return
      }

      setItems((prev) => [json.item, ...prev])
      setSelectedUrl(json.item.publicUrl)
      setActiveTab('library')
      setFolder(uploadFolder)
    } catch {
      setErrorMsg('Failed to process or upload image.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  if (!isOpen) return null

  const filteredItems = items.filter((item) => {
    const matchesFolder = folder === 'all' || item.folder === folder
    const matchesSearch =
      !search.trim() ||
      item.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      item.folder.toLowerCase().includes(search.trim().toLowerCase())
    return matchesFolder && matchesSearch
  })

  const formatBytes = (bytes: number) => {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E5EAF0] shadow-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5EAF0] flex items-center justify-between bg-[#F7F8FA]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFCC00] text-[#172033] flex items-center justify-center">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#172033]">{title}</h2>
              <p className="text-[11px] text-[#5F6B7A]">
                Choose an existing image from Supabase Storage or upload a new one.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5F6B7A] hover:text-[#172033] hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 border-b border-[#E5EAF0] flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'library'
                  ? 'border-[#FFCC00] text-[#172033]'
                  : 'border-transparent text-[#5F6B7A] hover:text-[#172033]'
              }`}
            >
              Media Library ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'upload'
                  ? 'border-[#FFCC00] text-[#172033]'
                  : 'border-transparent text-[#5F6B7A] hover:text-[#172033]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload New</span>
            </button>
          </div>

          {activeTab === 'library' && (
            <button
              type="button"
              onClick={() => loadMedia('all')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#5F6B7A] hover:text-[#172033] hover:bg-[#F7F8FA] cursor-pointer mb-1"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mx-5 mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'library' ? (
            <div className="space-y-4">
              {/* Filter + Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F7F8FA] border border-[#E5EAF0] rounded-xl">
                  {FOLDERS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setFolder(f.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        folder === f.key
                          ? 'bg-[#FFCC00] text-[#172033] shadow-2xs'
                          : 'text-[#5F6B7A] hover:text-[#172033]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#A0AEC0] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search filename..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E5EAF0] rounded-lg bg-[#F7F8FA] focus:outline-hidden"
                  />
                </div>
              </div>

              {loading ? (
                <div className="py-14 flex flex-col items-center justify-center text-xs text-[#5F6B7A]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#0E746D] mb-2" />
                  <span>Loading Supabase Storage media...</span>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-14 text-center border border-dashed border-[#E5EAF0] rounded-2xl bg-[#F8FAF9]">
                  <FolderOpen className="w-8 h-8 text-[#A0AEC0] mx-auto mb-2" />
                  <p className="text-xs font-bold text-[#172033]">No media files found in this folder</p>
                  <p className="text-[11px] text-[#5F6B7A] mt-1">
                    Switch to the &ldquo;Upload New&rdquo; tab to add images to Supabase Storage.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#FFCC00] text-[#172033] hover:bg-[#E6B800] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {filteredItems.map((item) => {
                    const isSelected = selectedUrl === item.publicUrl
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => setSelectedUrl(item.publicUrl)}
                        className={`group relative rounded-xl border overflow-hidden text-left transition-all cursor-pointer bg-white ${
                          isSelected
                            ? 'border-[#0E746D] ring-2 ring-[#0E746D]/30 shadow-sm'
                            : 'border-[#E5EAF0] hover:border-[#0E746D]/50'
                        }`}
                      >
                        <div className="aspect-square bg-[#F7F8FA] relative overflow-hidden">
                          <img
                            src={item.publicUrl}
                            alt={item.name}
                            className="w-full h-full object-cover object-top"
                          />
                          {isSelected && (
                            <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0E746D] text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3 h-3" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="text-[11px] font-semibold text-[#172033] truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center justify-between text-[9.5px] text-[#5F6B7A] mt-0.5">
                            <span className="uppercase font-bold text-[#0E746D]">{item.folder}</span>
                            <span>{formatBytes(item.size)}</span>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#172033] mb-1">
                  Target Storage Folder
                </label>
                <select
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  className="w-full sm:w-60 px-3 py-2 text-xs font-medium border border-[#E5EAF0] rounded-lg bg-white text-[#172033] focus:outline-hidden"
                >
                  <option value="doctors">doctors/</option>
                  <option value="departments">departments/</option>
                  <option value="careers">careers/</option>
                  <option value="general">general/</option>
                </select>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFileUpload(file)
                }}
                className="hidden"
              />

              <div
                onClick={() => !uploading && fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#CBD5E1] hover:border-[#0E746D] rounded-2xl p-10 text-center bg-[#F8FAF9] cursor-pointer transition-colors"
              >
                {uploading ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="w-8 h-8 animate-spin text-[#0E746D] mb-2" />
                    <p className="text-xs font-bold text-[#172033]">
                      Compressing &amp; uploading to Supabase Storage...
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-2xl bg-[#EAF7F4] text-[#0E746D] flex items-center justify-center mb-3">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-[#172033]">
                      Click to choose an image from your device
                    </p>
                    <p className="text-xs text-[#5F6B7A] mt-1">
                      Supports JPG, PNG, WEBP. Automatically optimized &amp; saved to{' '}
                      <span className="font-mono font-semibold">media/{uploadFolder}/</span>.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E5EAF0] bg-[#F7F8FA] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={selectedUrl}
              onChange={(e) => setSelectedUrl(e.target.value)}
              placeholder="Selected image URL..."
              className="w-full px-3 py-1.5 text-xs border border-[#E5EAF0] rounded-lg bg-white text-[#172033] focus:outline-hidden"
            />
          </div>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[#5F6B7A] hover:bg-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedUrl}
              onClick={() => {
                if (selectedUrl) {
                  onSelect(selectedUrl)
                  onClose()
                }
              }}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-[#FFCC00] text-[#172033] hover:bg-[#E6B800] disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
            >
              Use Selected Image
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
