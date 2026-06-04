import { cookies } from 'next/headers'
import { OAuthClient } from '@/types'

const AUTH_API_URL = process.env.AUTH_API_URL || 'https://auth.alphajee.com'

async function getAuthHeaders() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('alpha_session_token')?.value
  return {
    Cookie: `alpha_session_token=${sessionToken}`,
    'Content-Type': 'application/json',
  }
}

export async function getMyClients(): Promise<OAuthClient[]> {
  const headers = await getAuthHeaders()
  try {
    const res = await fetch(`${AUTH_API_URL}/api/v1/admin/my-clients`, {
      headers,
      next: { revalidate: 0 },
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.clients || []
  } catch (error) {
    console.error('Failed to fetch my clients:', error)
    return []
  }
}

export async function getAllClients(): Promise<OAuthClient[]> {
  const headers = await getAuthHeaders()
  try {
    const res = await fetch(`${AUTH_API_URL}/api/v1/admin/all-clients`, {
      headers,
      next: { revalidate: 0 },
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.clients || []
  } catch (error) {
    console.error('Failed to fetch all clients:', error)
    return []
  }
}
