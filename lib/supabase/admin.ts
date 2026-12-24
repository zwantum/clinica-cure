import { createClient } from '@supabase/supabase-js'

const SUPABASE_TIMEOUT_MS = 1800
const CIRCUIT_OPEN_MS = 60_000

let supabaseUnavailableUntil = 0

export function isSupabaseCircuitOpen(): boolean {
  return Date.now() < supabaseUnavailableUntil
}

export function markSupabaseUnavailable() {
  supabaseUnavailableUntil = Date.now() + CIRCUIT_OPEN_MS
}

export function createTimeoutFetch(timeoutMs = SUPABASE_TIMEOUT_MS): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    if (isSupabaseCircuitOpen()) {
      throw new Error('Supabase circuit open (temporarily unreachable)')
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    if (init?.signal) {
      if (init.signal.aborted) {
        clearTimeout(timer)
        controller.abort()
      } else {
        init.signal.addEventListener('abort', () => controller.abort(), { once: true })
      }
    }

    try {
      const res = await fetch(input, {
        ...init,
        signal: controller.signal,
      })
      return res
    } catch (err) {
      markSupabaseUnavailable()
      throw err
    } finally {
      clearTimeout(timer)
    }
  }
}

// Admin client with service role — NEVER expose to browser
// Only use in server-side actions and API routes
export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured')
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        fetch: createTimeoutFetch(),
      },
    },
  )
}
