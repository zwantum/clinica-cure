import { blogClient } from '@/lib/blogClient'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const sitemap = await blogClient.seo.getSitemap()
    return new Response(sitemap, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    })
  } catch {
    const fallbackXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`
    return new Response(fallbackXml, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    })
  }
}
