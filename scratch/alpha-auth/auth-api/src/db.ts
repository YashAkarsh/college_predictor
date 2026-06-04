import { Env, User, OAuthClient, OAuthSession, OTPRecord, Passkey } from './types'

export class D1Client {
  private db: D1Database

  constructor(env: Env) {
    this.db = env.DB
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const user = await this.db
      .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
      .bind(email ?? null)
      .first()
    return user ? this.parseUser(user) : null
  }

  async findUserByAlphaId(alpha_id: string): Promise<User | null> {
    const user = await this.db
      .prepare('SELECT * FROM users WHERE alpha_id = ?')
      .bind(alpha_id ?? null)
      .first()
    return user ? this.parseUser(user) : null
  }

  async findUserByUsername(username: string): Promise<User | null> {
    const user = await this.db
      .prepare('SELECT * FROM users WHERE username = ?')
      .bind(username ?? null)
      .first()
    return user ? this.parseUser(user) : null
  }

  async findUserByGoogleId(google_id: string): Promise<User | null> {
    const user = await this.db
      .prepare('SELECT * FROM users WHERE google_id = ?')
      .bind(google_id ?? null)
      .first()
    return user ? this.parseUser(user) : null
  }

  async findUserByMicrosoftId(microsoft_id: string): Promise<User | null> {
    const user = await this.db
      .prepare('SELECT * FROM users WHERE microsoft_id = ?')
      .bind(microsoft_id ?? null)
      .first()
    return user ? this.parseUser(user) : null
  }

  async createUser(user: User): Promise<string> {
    await this.db
      .prepare(
        `INSERT INTO users (alpha_id, email, username, password_hash, google_id, microsoft_id, profile, academic, onboarding, metadata) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        user.alpha_id ?? null,
        user.email ?? null,
        user.username ?? null,
        user.password_hash ?? null,
        user.google_id ?? null,
        user.microsoft_id ?? null,
        JSON.stringify(user.profile || {}),
        JSON.stringify(user.academic || {}),
        JSON.stringify(user.onboarding || {}),
        JSON.stringify(user.metadata || {})
      )
      .run()
    return user.alpha_id
  }

  async completeOnboarding(alpha_id: string, data: any): Promise<void> {
    const user = await this.findUserByAlphaId(alpha_id)
    if (!user) return

    const profile = {
      ...user.profile,
      dob: data.profile?.dob,
      phone: data.profile?.phone,
      country: data.profile?.country,
      state: data.profile?.state,
      city: data.profile?.city,
    }
    const academic = { ...user.academic, ...data.academic }
    const onboarding = {
      completed: true,
      found_via: data.onboarding?.found_via,
      primary_goal: data.onboarding?.primary_goal,
    }

    await this.db
      .prepare(
        `UPDATE users SET username = ?, profile = ?, academic = ?, onboarding = ? WHERE alpha_id = ?`
      )
      .bind(
        data.username ?? null,
        JSON.stringify(profile),
        JSON.stringify(academic),
        JSON.stringify(onboarding),
        alpha_id
      )
      .run()
  }

  async updateUserLogin(alpha_id: string): Promise<void> {
    const user = await this.findUserByAlphaId(alpha_id)
    if (!user) return

    const metadata = { ...user.metadata, last_login: new Date().toISOString() }
    await this.db
      .prepare('UPDATE users SET metadata = ? WHERE alpha_id = ?')
      .bind(JSON.stringify(metadata), alpha_id)
      .run()
  }

  async updateUserGoogleId(alpha_id: string, google_id: string, email?: string): Promise<void> {
    if (email) {
      await this.db
        .prepare('UPDATE users SET google_id = ?, email = ? WHERE alpha_id = ?')
        .bind(google_id ?? null, email.toLowerCase(), alpha_id ?? null)
        .run()
    } else {
      await this.db
        .prepare('UPDATE users SET google_id = ? WHERE alpha_id = ?')
        .bind(google_id ?? null, alpha_id ?? null)
        .run()
    }
  }

  async updateUserMicrosoftId(
    alpha_id: string,
    microsoft_id: string,
    email?: string
  ): Promise<void> {
    if (email) {
      await this.db
        .prepare('UPDATE users SET microsoft_id = ?, email = ? WHERE alpha_id = ?')
        .bind(microsoft_id ?? null, email.toLowerCase(), alpha_id ?? null)
        .run()
    } else {
      await this.db
        .prepare('UPDATE users SET microsoft_id = ? WHERE alpha_id = ?')
        .bind(microsoft_id ?? null, alpha_id ?? null)
        .run()
    }
  }

  async updateUserPassword(alpha_id: string, password_hash: string): Promise<void> {
    await this.db
      .prepare('UPDATE users SET password_hash = ? WHERE alpha_id = ?')
      .bind(password_hash, alpha_id)
      .run()
  }

  async updateUserProfile(alpha_id: string, data: any): Promise<void> {
    const user = await this.findUserByAlphaId(alpha_id)
    if (!user) return

    const profile = {
      ...user.profile,
      display_name: data.profile?.display_name || user.profile.display_name,
      dob: data.profile?.dob || user.profile.dob,
      phone: data.profile?.phone || user.profile.phone,
      country: data.profile?.country || user.profile.country,
      state: data.profile?.state || user.profile.state,
      city: data.profile?.city || user.profile.city,
    }
    const academic = { ...user.academic, ...data.academic }

    await this.db
      .prepare(`UPDATE users SET profile = ?, academic = ? WHERE alpha_id = ?`)
      .bind(JSON.stringify(profile), JSON.stringify(academic), alpha_id)
      .run()
  }

  async findClient(client_id: string): Promise<OAuthClient | null> {
    const client = await this.db
      .prepare('SELECT * FROM oauth_clients WHERE client_id = ?')
      .bind(client_id ?? null)
      .first()
    if (!client) return null
    return this.parseClient(client)
  }

  async listClientsByOwner(owner_id: string): Promise<OAuthClient[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM oauth_clients WHERE owner_id = ? ORDER BY created_at DESC')
      .bind(owner_id)
      .all()
    return results.map((row) => this.parseClient(row))
  }

  async listAllClients(): Promise<OAuthClient[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM oauth_clients ORDER BY created_at DESC')
      .all()
    return results.map((row) => this.parseClient(row))
  }

  async createClient(client: Partial<OAuthClient>): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO oauth_clients (client_id, client_secret_hash, client_name, allowed_redirect_uris, owner_id, status, description, website_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        client.client_id,
        client.client_secret_hash,
        client.client_name,
        JSON.stringify(client.allowed_redirect_uris || []),
        client.owner_id,
        client.status || 'pending',
        client.description || null,
        client.website_url || null,
        client.created_at || Date.now(),
        client.updated_at || Date.now()
      )
      .run()
  }

  async updateClientStatus(client_id: string, status: string): Promise<void> {
    await this.db
      .prepare('UPDATE oauth_clients SET status = ?, updated_at = ? WHERE client_id = ?')
      .bind(status, Date.now(), client_id)
      .run()
  }

  async updateClientDetails(client_id: string, data: Partial<OAuthClient>): Promise<void> {
    const sets = []
    const binds = []
    if (data.client_name) {
      sets.push('client_name = ?')
      binds.push(data.client_name)
    }
    if (data.allowed_redirect_uris) {
      sets.push('allowed_redirect_uris = ?')
      binds.push(JSON.stringify(data.allowed_redirect_uris))
    }
    if (data.description) {
      sets.push('description = ?')
      binds.push(data.description)
    }
    if (data.website_url) {
      sets.push('website_url = ?')
      binds.push(data.website_url)
    }

    if (sets.length === 0) return

    sets.push('updated_at = ?')
    binds.push(Date.now())
    binds.push(client_id)

    await this.db
      .prepare(`UPDATE oauth_clients SET ${sets.join(', ')} WHERE client_id = ?`)
      .bind(...binds)
      .run()
  }

  private parseClient(row: any): OAuthClient {
    return {
      client_id: row.client_id as string,
      client_secret_hash: row.client_secret_hash as string,
      client_name: row.client_name as string,
      allowed_redirect_uris: JSON.parse(row.allowed_redirect_uris as string),
      owner_id: row.owner_id as string,
      status: row.status as any,
      description: row.description as string,
      website_url: row.website_url as string,
      created_at: row.created_at as number,
      updated_at: row.updated_at as number,
    }
  }

  async saveOAuthSession(session: OAuthSession): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO oauth_sessions (code, alpha_id, client_id, redirect_uri, expires_at) VALUES (?, ?, ?, ?, ?)`
      )
      .bind(
        session.code ?? null,
        session.alpha_id ?? null,
        session.client_id ?? null,
        session.redirect_uri ?? null,
        new Date(session.expires_at).getTime()
      )
      .run()
  }

  async findOAuthSession(code: string): Promise<OAuthSession | null> {
    const session = await this.db
      .prepare('SELECT * FROM oauth_sessions WHERE code = ?')
      .bind(code ?? null)
      .first()
    if (!session) return null
    return {
      code: session.code as string,
      alpha_id: session.alpha_id as string,
      client_id: session.client_id as string,
      redirect_uri: session.redirect_uri as string,
      expires_at: new Date(session.expires_at as number),
    }
  }

  async deleteOAuthSession(code: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM oauth_sessions WHERE code = ?')
      .bind(code ?? null)
      .run()
  }

  async saveOTP(record: OTPRecord): Promise<void> {
    await this.db
      .prepare('DELETE FROM otp WHERE email = ?')
      .bind(record.email ?? null)
      .run()
    await this.db
      .prepare('INSERT INTO otp (email, otp, expires_at) VALUES (?, ?, ?)')
      .bind(record.email ?? null, record.otp ?? null, new Date(record.expires_at).getTime())
      .run()
  }

  async findOTP(email: string): Promise<OTPRecord | null> {
    const record = await this.db
      .prepare('SELECT * FROM otp WHERE email = ?')
      .bind(email ?? null)
      .first()
    if (!record) return null
    return {
      email: record.email as string,
      otp: record.otp as string,
      expires_at: new Date(record.expires_at as number),
    }
  }

  async deleteOTP(email: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM otp WHERE email = ?')
      .bind(email ?? null)
      .run()
  }

  async savePasskey(passkey: Passkey): Promise<void> {
    await this.db
      .prepare(
        'INSERT INTO passkeys (credential_id, user_id, public_key, algorithm) VALUES (?, ?, ?, ?)'
      )
      .bind(
        passkey.credential_id ?? null,
        passkey.user_id ?? null,
        passkey.public_key ?? null,
        passkey.algorithm ?? null
      )
      .run()
  }

  async findPasskey(credential_id: string): Promise<Passkey | null> {
    const record = await this.db
      .prepare('SELECT * FROM passkeys WHERE credential_id = ?')
      .bind(credential_id ?? null)
      .first()
    if (!record) return null
    return {
      credential_id: record.credential_id as string,
      user_id: record.user_id as string,
      public_key: record.public_key as string,
      algorithm: record.algorithm as string,
    }
  }

  async countPasskeysByUser(user_id: string): Promise<number> {
    const result = await this.db
      .prepare('SELECT COUNT(*) as count FROM passkeys WHERE user_id = ?')
      .bind(user_id)
      .first()
    return (result?.count as number) || 0
  }

  private parseUser(row: any): User {
    return {
      alpha_id: row.alpha_id,
      email: row.email,
      username: row.username,
      password_hash: row.password_hash,
      google_id: row.google_id,
      microsoft_id: row.microsoft_id,
      profile: JSON.parse(row.profile || '{}'),
      academic: JSON.parse(row.academic || '{}'),
      onboarding: JSON.parse(row.onboarding || '{}'),
      metadata: JSON.parse(row.metadata || '{}'),
    }
  }
}
