import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export const runtime = 'edge'

const AUTH_API_URL = process.env.AUTH_API_URL || 'https://auth.alphajee.com'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params
  return proxy(request, resolvedParams.path)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params
  return proxy(request, resolvedParams.path)
}

async function proxy(request: NextRequest, pathParts: string[]) {
  const path = pathParts.join('/')
  const searchParams = request.nextUrl.searchParams.toString()
  const url = `${AUTH_API_URL}/api/v1/${path}${searchParams ? `?${searchParams}` : ''}`

  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('alpha_session_token')?.value

  const headers = new Headers()
  if (sessionToken) {
    headers.set('Cookie', `alpha_session_token=${sessionToken}`)
  }

  // Copy relevant headers from original request
  const contentType = request.headers.get('content-type')
  if (contentType) headers.set('content-type', contentType)

  try {
    const options: RequestInit = {
      method: request.method,
      headers,
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      options.body = await request.text()
    }

    const res = await fetch(url, options)
    const data = await res.json()

    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    console.error(`Proxy error for ${url}:`, error)
    return NextResponse.json({ error: 'Proxy error' }, { status: 500 })
  }
}
