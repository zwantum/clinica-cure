'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Image as ImageIcon,
  Upload,
  Search,
  Trash2,
  Edit3,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  FolderOpen,
  X,
  Loader2,
} from 'lucide-react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { PageHeader } from '../components/PageHeader'
import { LoadingState } from '../components/LoadingState'
import { compressUploadedImage } from '@/lib/compressImage'
import type { MediaItem } from '../components/MediaPickerModal'

const FOLDERS = [
  { key: 'all', label: 'All Media' },
  { key: 'doctors', label: 'Doctors' },
  { key: 'departments', label: 'Departments' },
  { key: 'careers', label: 'Careers' },
  { key: 'general', label: 'General' },
]

export default function MediaLibraryPage() {
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [folderFilter, setFolderFilter] = useState('all')
  const [uploadFolder, setUploadFolder] = useState('doctors')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPaths, setSelectedPaths] = useState<string[]>([])
  const [copiedPath, setCopiedPath] = useState<string | null>(null)
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null)
  const [editName, setEditName] = useState('')
  const [editFolder, setEditFolder] = useState('doctors')
  const [savingEdit, setSavingEdit] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadMedia = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/media?folder=all', { cache: 'no-store' })
      const json = await res.json()
      if (json?.success && Array.isArray(json.items)) {
        setItems(json.items)
      } else {
        setErrorMsg(json?.error || 'Could not load Supabase Storage media.')
      }
    } catch {
      setErrorMsg('Failed to fetch media library.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMedia()
  }, [])

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    setErrorMsg('')

    try {
      const uploaded: MediaItem[] = []
      for (const file of Array.from(files)) {
        const compressed = await compressUploadedImage(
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
            dataUrl: compressed,
            fileName: `${baseName}.webp`,
            folder: uploadFolder,
          }),
        })
        const json = await res.json()
        if (res.ok && json?.success && json?.item) {
          uploaded.push(json.item)
        } else {
          setErrorMsg(json?.error || `Failed to upload ${file.name}`)
        }
      }

      if (uploaded.length > 0) {
        setItems((prev) => [...uploaded, ...prev])
      }
    } catch {
      setErrorMsg('Error uploading image(s).')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDelete = async (paths: string[]) => {
    if (paths.length === 0) return
    setErrorMsg('')
    try {
      const res = await fetch('/api/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths }),
      })
      const json = await res.json()
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error || 'Failed to delete media.')
        return
      }
      const deletedSet = new Set(paths)
      setItems((prev) => prev.filter((item) => !deletedSet.has(item.path)))
      setSelectedPaths((prev) => prev.filter((p) => !deletedSet.has(p)))
    } catch {
      setErrorMsg('Failed to delete media.')
    }
  }

  const openEditModal = (item: MediaItem) => {
    setEditingItem(item)
    setEditName(item.name)
    setEditFolder(item.folder)
  }

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem || !editName.trim()) return
    setSavingEdit(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/media', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPath: editingItem.path,
          newName: editName.trim(),
          folder: editFolder,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error || 'Could not rename/move file.')
        return
      }
      setEditingItem(null)
      await loadMedia()
    } catch {
      setErrorMsg('Failed to update media file.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleCopyUrl = (item: MediaItem) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(item.publicUrl)
      setCopiedPath(item.path)
      setTimeout(() => setCopiedPath(null), 1800)
    }
  }

  const toggleSelect = (path: string) => {
    setSelectedPaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    )
  }

  const filteredItems = items.filter((item) => {
    const matchesFolder = folderFilter === 'all' || item.folder === folderFilter
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.folder.toLowerCase().includes(q)
    return matchesFolder && matchesSearch
  })

  const formatBytes = (bytes: number) => {
    if (!bytes) return '—'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (loading) {
    return <LoadingState message="Loading Supabase Storage media library..." />
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Media Library' }]} />

      <PageHeader
        title="Hospital Media Library"
        description="Upload, rename, organize, and manage all images stored in Supabase Storage across doctors, departments, and careers."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className="py-2 px-3 text-xs font-semibold border border-[#E5EAF0] rounded-lg bg-white text-[#172033] focus:outline-hidden cursor-pointer"
              title="Target folder for new uploads"
            >
              <option value="doctors">Folder: doctors/</option>
              <option value="departments">Folder: departments/</option>
              <option value="careers">Folder: careers/</option>
              <option value="general">Folder: general/</option>
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleUploadFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#172033] bg-[#FFCC00] hover:bg-[#E6B800] transition-colors shadow-xs cursor-pointer disabled:opacity-60"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{uploading ? 'Uploading...' : 'Upload Media'}</span>
            </button>
          </div>
        }
      />

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Folder Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5EAF0] rounded-xl shadow-xs">
          {FOLDERS.map((f) => {
            const count =
              f.key === 'all' ? items.length : items.filter((i) => i.folder === f.key).length
            const isActive = folderFilter === f.key
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFolderFilter(f.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#FFCC00] text-[#172033] shadow-xs'
                    : 'text-[#5F6B7A] hover:text-[#172033] hover:bg-[#F7F8FA]'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`min-w-[20px] text-center px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                    isActive ? 'bg-white/85 text-[#172033]' : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={loadMedia}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#E5EAF0] text-[#5F6B7A] hover:text-[#172033] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Storage</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 bg-white border border-[#E5EAF0] rounded-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#A0AEC0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search images by filename or folder..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5EAF0] rounded-lg focus:outline-hidden bg-[#F7F8FA]"
          />
        </div>
        <span className="text-xs text-[#5F6B7A] font-medium">
          Showing {filteredItems.length} of {items.length} file{items.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Bulk Selection Bar */}
      {selectedPaths.length > 0 && (
        <div className="p-3.5 bg-[#FFFDF2] border border-[#FFCC00] text-[#172033] rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-md bg-[#FFCC00] text-[#172033] font-bold text-xs">
              {selectedPaths.length} selected
            </span>
            <span className="text-xs text-[#5F6B7A] font-medium">
              Remove selected files permanently from Supabase Storage
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDelete(selectedPaths)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-red-200 hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedPaths([])}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5F6B7A] hover:bg-white cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Media Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-[#E5EAF0] rounded-2xl p-12 text-center shadow-xs">
          <FolderOpen className="w-10 h-10 text-[#A0AEC0] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#172033]">No media files found</h3>
          <p className="text-xs text-[#5F6B7A] mt-1 max-w-md mx-auto">
            Upload images using the &ldquo;Upload Media&rdquo; button above. Uploaded doctor photos also appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredItems.map((item) => {
            const isSelected = selectedPaths.includes(item.path)
            const isCopied = copiedPath === item.path
            return (
              <div
                key={item.path}
                className={`bg-white rounded-2xl border overflow-hidden shadow-xs transition-all flex flex-col justify-between ${
                  isSelected ? 'border-[#0E746D] ring-2 ring-[#0E746D]/25' : 'border-[#E5EAF0]'
                }`}
              >
                <div className="relative aspect-square bg-[#F7F8FA] overflow-hidden group">
                  <img
                    src={item.publicUrl}
                    alt={item.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(item.path)}
                    aria-label={`Select ${item.name}`}
                    className="absolute top-2.5 left-2.5 w-4 h-4 rounded accent-[#0E746D] cursor-pointer shadow-xs"
                  />
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase bg-white/90 text-[#0E746D] border border-[#E5EAF0]">
                    {item.folder}
                  </span>
                </div>

                <div className="p-3 space-y-2">
                  <div>
                    <p className="text-xs font-bold text-[#172033] truncate" title={item.name}>
                      {item.name}
                    </p>
                    <p className="text-[10.5px] text-[#5F6B7A] mt-0.5">
                      {formatBytes(item.size)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-2 border-t border-[#E5EAF0]">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item)}
                      title="Copy Public URL"
                      className="p-1.5 rounded-md text-[#5F6B7A] hover:text-[#0E746D] hover:bg-[#EAF7F4] cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Rename or Move Folder"
                      className="p-1.5 rounded-md text-[#5F6B7A] hover:text-[#172033] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={item.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open Original Image"
                      className="p-1.5 rounded-md text-[#5F6B7A] hover:text-[#172033] hover:bg-[#F7F8FA]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete([item.path])}
                      title="Delete Permanently"
                      className="p-1.5 rounded-md text-[#5F6B7A] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Rename / Move Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5EAF0] shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5EAF0] flex items-center justify-between bg-[#F7F8FA]">
              <h2 className="text-sm font-bold text-[#172033]">Edit Media File</h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 rounded-lg text-[#5F6B7A] hover:text-[#172033] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRename} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#172033] mb-1">File Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block font-bold text-[#172033] mb-1">Folder</label>
                <select
                  value={editFolder}
                  onChange={(e) => setEditFolder(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E5EAF0] rounded-lg bg-white focus:outline-hidden"
                >
                  <option value="doctors">doctors/</option>
                  <option value="departments">departments/</option>
                  <option value="careers">careers/</option>
                  <option value="general">general/</option>
                </select>
              </div>
              <div className="pt-3 border-t border-[#E5EAF0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg font-semibold text-[#5F6B7A] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-lg font-bold bg-[#FFCC00] text-[#172033] hover:bg-[#E6B800] cursor-pointer disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
