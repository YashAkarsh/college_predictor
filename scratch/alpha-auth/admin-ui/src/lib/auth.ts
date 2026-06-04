import { cookies } from 'next/headers'
import { User } from '@/types'

const AUTH_API_URL = process.env.AUTH_API_URL || 'https://auth.alphajee.com'

export async function getUser(): Promise<User> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('alpha_session_token')?.value

  if (!sessionToken) {
    return { logged_in: false }
  }

  try {
    const res = await fetch(`${AUTH_API_URL}/api/v1/me`, {
      headers: {
        Cookie: `alpha_session_token=${sessionToken}`,
      },
      next: { revalidate: 0 }, // Disable caching for auth checks
    })

    if (!res.ok) {
      return { logged_in: false }
    }

    return await res.json()
  } catch (error) {
    console.error('Auth API error:', error)
    return { logged_in: false }
  }
}
