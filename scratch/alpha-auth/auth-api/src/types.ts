export interface Env {
  // Database
  DB: D1Database

  // Google OAuth
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string

  // Microsoft OAuth
  MICROSOFT_CLIENT_ID: string
  MICROSOFT_CLIENT_SECRET: string
  MICROSOFT_TENANT_ID: string

  // Email (Resend)
  RESEND_API_KEY: string

  // Security
  JWT_SECRET: string
  TURNSTILE_SECRET_KEY: string

  // Key-Value Store
  KV_AUTH_CHALLENGES: KVNamespace

  // Static Assets Binding
  ASSETS: { fetch: typeof fetch }
}

export interface User {
  alpha_id: string
  email: string
  username?: string
  password_hash?: string
  google_id?: string
  microsoft_id?: string
  profile: {
    display_name: string
    avatar_url: string
    dob?: string
    phone?: string
    country?: string
    state?: string
    city?: string
  }
  academic: {
    status?: string
    target_year?: number
    stream?: string
    prep_mode?: string
    coaching?: string
    batch_schedule?: string
    secondary_exams?: string[]
  }
  onboarding: {
    completed: boolean
    found_via?: string
    primary_goal?: string
  }
  metadata: {
    created_at: Date | string
    last_login: Date | string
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

export interface OAuthSession {
  code: string
  alpha_id: string
  client_id: string
  redirect_uri: string
  expires_at: Date | number
}

export interface OTPRecord {
  email: string
  otp: string
  expires_at: Date | number
}

export interface Passkey {
  credential_id: string
  user_id: string
  public_key: string
  algorithm: string
}
