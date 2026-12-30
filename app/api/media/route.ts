import { NextResponse } from 'next/server'
import { createAdminClient, isSupabaseCircuitOpen } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

const BUCKET = 'media'
const KNOWN_FOLDERS = ['doctors', 'departments', 'careers', 'general']

async function ensurePublicBucket(supabase: ReturnType<typeof createAdminClient>) {
  const { data: bucketInfo } = await supabase.storage.getBucket(BUCKET)
  if (!bucketInfo) {
    await supabase.storage.createBucket(BUCKET, { public: true })
  }
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || `image-${Date.now()}.webp`
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const folderParam = (searchParams.get('folder') || 'all').toLowerCase()

  if (isSupabaseCircuitOpen()) {
    return NextResponse.json({ success: true, items: [], offline: true })
  }

  try {
    const supabase = createAdminClient()
    await ensurePublicBucket(supabase)

    const foldersToScan =
      folderParam === 'all'
        ? ['', ...KNOWN_FOLDERS]
        : [folderParam === 'root' ? '' : folderParam]

    const allItems: Array<{
      name: string
      path: string
      folder: string
      publicUrl: string
      size: number
      contentType: string
      createdAt: string
      updatedAt: string
    }> = []

    for (const folder of foldersToScan) {
      const { data, error } = await supabase.storage.from(BUCKET).list(folder, {
        limit: 200,
        sortBy: { column: 'created_at', order: 'desc' },
      })

      if (error || !Array.isArray(data)) continue

      for (const entry of data) {
        // Skip folder placeholders (entries without metadata/id)
        if (!entry.id || entry.name === '.emptyFolderPlaceholder') continue
        const fullPath = folder ? `${folder}/${entry.name}` : entry.name
        const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(fullPath)
        allItems.push({
          name: entry.name,
          path: fullPath,
          folder: folder || 'general',
          publicUrl: pub?.publicUrl || '',
          size: Number(entry.metadata?.size || 0),
          contentType: String(entry.metadata?.mimetype || 'image/*'),
          createdAt: entry.created_at || '',
          updatedAt: entry.updated_at || entry.created_at || '',
        })
      }
    }

    // Sort newest first across all folders
    allItems.sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0
      return tb - ta
    })

    return NextResponse.json({ success: true, items: allItems })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to list media', items: [] },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  if (isSupabaseCircuitOpen()) {
    return NextResponse.json(
      { success: false, error: 'Supabase Storage is currently unreachable.' },
      { status: 503 }
    )
  }

  try {
    const supabase = createAdminClient()
    await ensurePublicBucket(supabase)

    const contentTypeHeader = request.headers.get('content-type') || ''
    let buffer: Buffer
    let mimeType = 'image/webp'
    let rawName = `upload-${Date.now()}.webp`
    let folder = 'general'

    if (contentTypeHeader.includes('multipart/form-data')) {
      const form = await request.formData()
      const file = form.get('file') as File | null
      const folderInput = String(form.get('folder') || 'general').toLowerCase()
      const customName = String(form.get('fileName') || '').trim()

      if (!file) {
        return NextResponse.json({ success: false, error: 'No file provided.' }, { status: 400 })
      }

      const arrBuf = await file.arrayBuffer()
      buffer = Buffer.from(arrBuf)
      mimeType = file.type || 'image/jpeg'
      rawName = customName || file.name || rawName
      folder = KNOWN_FOLDERS.includes(folderInput) ? folderInput : 'general'
    } else {
      const body = await request.json()
      const dataUrl = String(body?.dataUrl || '')
      const folderInput = String(body?.folder || 'general').toLowerCase()
      folder = KNOWN_FOLDERS.includes(folderInput) ? folderInput : 'general'

      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
      if (!match) {
        return NextResponse.json({ success: false, error: 'Invalid image data.' }, { status: 400 })
      }
      mimeType = match[1]
      buffer = Buffer.from(match[2], 'base64')
      const ext = mimeType.includes('webp') ? 'webp' : mimeType.includes('png') ? 'png' : 'jpg'
      rawName = body?.fileName ? String(body.fileName) : `image-${Date.now()}.${ext}`
      if (!/\.[a-z0-9]+$/i.test(rawName)) {
        rawName = `${rawName}.${ext}`
      }
    }

    const safeName = sanitizeFileName(rawName)
    const dotIdx = safeName.lastIndexOf('.')
    const basePart = dotIdx > 0 ? safeName.slice(0, dotIdx) : safeName
    const extPart = dotIdx > 0 ? safeName.slice(dotIdx) : '.webp'
    const uniqueName = `${basePart}-${Date.now().toString().slice(-5)}${extPart}`
    const fullPath = `${folder}/${uniqueName}`

    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(fullPath, buffer, { contentType: mimeType, upsert: true })

    if (uploadErr) {
      return NextResponse.json({ success: false, error: uploadErr.message }, { status: 500 })
    }

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(fullPath)
    return NextResponse.json({
      success: true,
      item: {
        name: uniqueName,
        path: fullPath,
        folder,
        publicUrl: pub?.publicUrl || '',
        size: buffer.length,
        contentType: mimeType,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Upload failed' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  if (isSupabaseCircuitOpen()) {
    return NextResponse.json(
      { success: false, error: 'Supabase Storage is currently unreachable.' },
      { status: 503 }
    )
  }

  try {
    const body = await request.json()
    const oldPath = String(body?.oldPath || '').trim()
    const newName = String(body?.newName || '').trim()
    const targetFolder = body?.folder ? String(body.folder).toLowerCase() : ''

    if (!oldPath || !newName) {
      return NextResponse.json(
        { success: false, error: 'oldPath and newName are required.' },
        { status: 400 }
      )
    }

    const parts = oldPath.split('/')
    const currentFolder = parts.length > 1 ? parts.slice(0, -1).join('/') : ''
    const currentFile = parts[parts.length - 1]
    const currentExt = currentFile.includes('.') ? currentFile.slice(currentFile.lastIndexOf('.')) : '.webp'

    let safeNew = sanitizeFileName(newName)
    if (!/\.[a-z0-9]+$/i.test(safeNew)) {
      safeNew = `${safeNew}${currentExt}`
    }

    const destFolder = targetFolder || currentFolder
    const newPath = destFolder ? `${destFolder}/${safeNew}` : safeNew

    if (oldPath === newPath) {
      return NextResponse.json({ success: true, newPath })
    }

    const supabase = createAdminClient()
    const { error } = await supabase.storage.from(BUCKET).move(oldPath, newPath)
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(newPath)
    return NextResponse.json({
      success: true,
      newPath,
      name: safeNew,
      publicUrl: pub?.publicUrl || '',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to rename media' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  if (isSupabaseCircuitOpen()) {
    return NextResponse.json(
      { success: false, error: 'Supabase Storage is currently unreachable.' },
      { status: 503 }
    )
  }

  try {
    const body = await request.json()
    const paths: string[] = Array.isArray(body?.paths)
      ? body.paths
      : body?.path
        ? [body.path]
        : []

    if (paths.length === 0) {
      return NextResponse.json({ success: false, error: 'Media path(s) required.' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase.storage.from(BUCKET).remove(paths)
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete media' },
      { status: 500 }
    )
  }
}
