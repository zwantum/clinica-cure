import { createClient } from '@supabase/supabase-js'
import { createBlogClient, SupabaseDatabaseAdapter } from '@zwantum/blog/core'
import { SupabaseStorageAdapter } from '@zwantum/blog/storage'

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://xxxznjkotqwomxuwqeri.supabase.co'

const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4eHpuamtvdHF3b214dXdxZXJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4Njc2NzMsImV4cCI6MjEwNzQ0MzY3M30._k58K5aJTGIjIwuLiVC0SrLhRZwvZIcjIl8purpd2fk'

const BLOG_SUPABASE_TIMEOUT_MS = 5000
const BLOG_CIRCUIT_COOLDOWN_MS = 10_000
let blogSupabaseUnavailableUntil = 0

function makeFastFailResponse(reason: string): Response {
  // Return HTTP 400 so @supabase/supabase-js fetchWithRetry does NOT retry for ~7s
  return new Response(JSON.stringify({ message: reason, code: 'SUPABASE_UNREACHABLE' }), {
    status: 400,
    statusText: 'Bad Request',
    headers: { 'Content-Type': 'application/json' },
  })
}

function blogTimeoutFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (Date.now() < blogSupabaseUnavailableUntil) {
    return Promise.resolve(makeFastFailResponse('Supabase host unreachable (circuit open)'))
  }

  const controller = new AbortController()
  if (init?.signal) {
    if (init.signal.aborted) {
      return Promise.resolve(makeFastFailResponse('Supabase request aborted'))
    }
    init.signal.addEventListener('abort', () => controller.abort('Caller aborted'), { once: true })
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  const timeoutPromise = new Promise<Response>((resolve) => {
    timer = setTimeout(() => {
      blogSupabaseUnavailableUntil = Date.now() + BLOG_CIRCUIT_COOLDOWN_MS
      try {
        controller.abort('Supabase timeout')
      } catch {
        // ignore
      }
      resolve(makeFastFailResponse(`Supabase request timed out after ${BLOG_SUPABASE_TIMEOUT_MS}ms`))
    }, BLOG_SUPABASE_TIMEOUT_MS)
  })

  const fetchPromise = fetch(input, { ...init, signal: controller.signal })
    .then((res) => {
      blogSupabaseUnavailableUntil = 0
      return res
    })
    .catch(() => {
      blogSupabaseUnavailableUntil = Date.now() + BLOG_CIRCUIT_COOLDOWN_MS
      return makeFastFailResponse('Supabase host unreachable')
    })

  return Promise.race([fetchPromise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer)
  })
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  global: {
    fetch: blogTimeoutFetch,
  },
})

export const blogClient = createBlogClient({
  db: new SupabaseDatabaseAdapter(supabase as any),
  storage: new SupabaseStorageAdapter(supabase as any, { defaultBucket: 'media' }),
})
