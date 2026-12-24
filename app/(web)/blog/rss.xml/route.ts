import { blogClient } from '@/lib/blogClient'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const rss = await blogClient.seo.getRss()
    return new Response(rss, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    })
  } catch {
    const fallbackRss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Clinica Cure Blog</title></channel></rss>`
    return new Response(fallbackRss, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    })
  }
}
