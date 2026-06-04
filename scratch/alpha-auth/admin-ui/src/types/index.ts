export interface User {
  logged_in: boolean
  alpha_id?: string
  email?: string
  username?: string
  profile?: {
    display_name: string
    avatar_url: string
  }
}

export interface OAuthClient {
  client_id: string
  client_secret_hash: string
  client_name: string
  allowed_redirect_uris: string[]
  owner_id: string
  status: 'pending' | 'approved' | 'rejected' | 'revoked'
  description?: string
  website_url?: string
  created_at: number
  updated_at: number
}
