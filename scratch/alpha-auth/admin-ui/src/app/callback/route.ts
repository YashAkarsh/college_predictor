import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export const runtime = 'edge'

const AUTH_API_URL = process.env.AUTH_API_URL || 'https://auth.alphajee.com'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')

  if (!code) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  const host = request.headers.get('host') || 'admin.alphajee.com'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  const redirectUri = `${protocol}://${host}/callback`

  try {
    const res = await fetch(`${AUTH_API_URL}/api/v1/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        client_id: 'admin-panel',
        client_secret: 'system-internal',
        redirect_uri: redirectUri,
      }),
    })

    const data = await res.json()

    if (data.access_token) {
      const cookieStore = await cookies()
      cookieStore.set('alpha_session_token', data.access_token, {
        path: '/',
        secure: protocol === 'https',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 3600 * 24 * 30, // 30 days
      })
    }
  } catch (error) {
    console.error('Code exchange failed:', error)
  }

  return NextResponse.redirect(new URL('/', request.url))
}
