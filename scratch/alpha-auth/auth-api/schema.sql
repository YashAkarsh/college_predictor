CREATE TABLE users (
  alpha_id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE,
  password_hash TEXT,
  google_id TEXT UNIQUE,
  microsoft_id TEXT UNIQUE,
  profile TEXT,
  academic TEXT,
  onboarding TEXT,
  metadata TEXT
);

CREATE TABLE oauth_clients (
  client_id TEXT PRIMARY KEY,
  client_secret_hash TEXT NOT NULL,
  client_name TEXT NOT NULL,
  allowed_redirect_uris TEXT,
  owner_id TEXT NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected, revoked
  description TEXT,
  website_url TEXT,
  created_at INTEGER,
  updated_at INTEGER,
  FOREIGN KEY (owner_id) REFERENCES users(alpha_id)
);

CREATE TABLE oauth_sessions (
  code TEXT PRIMARY KEY,
  alpha_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE otp (
  email TEXT PRIMARY KEY,
  otp TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE passkeys (
    credential_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    public_key TEXT NOT NULL,
    algorithm TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(alpha_id) ON DELETE CASCADE
);