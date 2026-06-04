# Implementation Plan: Biometric Passkeys

## 1. Objective

Implement biometric passkeys for secure, passwordless authentication across the `@auth-ui` frontend and `@auth-api` Cloudflare Worker backend. This uses the `@passwordless-id/webauthn` library, storing public keys in D1 and transient authentication challenges in KV.

## 2. Scope & Key Files

- **Database (`auth-api/schema.sql`)**: Add a `passkeys` table referencing `users(alpha_id)`.
- **Infrastructure (`auth-api/wrangler.jsonc`, `auth-api/src/types.ts`)**: Add a KV namespace binding for storing temporary challenge strings.
- **Backend API (`auth-api/src/db.ts`, `auth-api/src/index.ts`)**: Add WebAuthn challenge/verify endpoints for both registration and login.
- **Frontend (`auth-ui/src/App.tsx`, `auth-ui/index.html`)**: Add conditional autofill for login and a registration prompt in the profile dashboard.
- **Dependencies**: Add `@passwordless-id/webauthn` to both `auth-api` and `auth-ui`.

## 3. Implementation Steps

### Phase 1: Infrastructure & Database

1. **Dependencies**:
   - Run `npm install @passwordless-id/webauthn` in both `auth-api` and `auth-ui`.
2. **Schema Update (`auth-api/schema.sql`)**:
   - Create `passkeys` table with columns: `credential_id` (PK), `user_id` (FK to `users.alpha_id`), `public_key`, and `algorithm`.
3. **KV Binding (`auth-api/wrangler.jsonc` & `auth-api/src/types.ts`)**:
   - Add a `kv_namespaces` configuration to `wrangler.jsonc` named `KV_AUTH_CHALLENGES`.
   - Update `Env` interface in `types.ts` to include `KV_AUTH_CHALLENGES: KVNamespace`.

### Phase 2: Backend DB Client

1. **Passkey Queries (`auth-api/src/db.ts`)**:
   - Add `savePasskey(credential_id, user_id, public_key, algorithm)`
   - Add `findPasskey(credential_id)` to fetch passkey details.

### Phase 3: Backend API Routes (`auth-api/src/index.ts`)

Add the following `/api/v1/passkey/...` endpoints:

1. **Registration Challenge** (`POST /register-challenge`):
   - Authenticated route (verifies `alpha_session_token`).
   - Generates `crypto.randomUUID()`.
   - Stores challenge in `KV_AUTH_CHALLENGES` for 2 mins keyed by `reg-{alpha_id}`.
2. **Registration Verify** (`POST /register-verify`):
   - Authenticated route.
   - Retrieves challenge from KV.
   - Verifies payload via `server.verifyRegistration` (from `@passwordless-id/webauthn`).
   - Saves public key to D1 via `db.savePasskey`.
3. **Login Challenge** (`POST /login-challenge`):
   - Unauthenticated route.
   - Generates a generic challenge and a `challengeId`.
   - Stores challenge in KV keyed by `login-{challengeId}`.
   - Returns both to client.
4. **Login Verify** (`POST /login-verify`):
   - Unauthenticated route.
   - Looks up `credentialId` in D1 to find the `user_id` and `public_key`.
   - Retrieves expected challenge from KV using `challengeId`.
   - Verifies authentication via `server.verifyAuthentication`.
   - On success, issues a new `alpha_session_token` JWT and sets the HTTP-only cookie, and updates `last_login`.

### Phase 4: Frontend Integration (`auth-ui/src/App.tsx`)

1. **Conditional Login Autofill**:
   - Add `initPasskeyAutofill()` that checks `PublicKeyCredential.isConditionalMediationAvailable()`.
   - Fetch `/login-challenge`, then call `client.authenticate({ mediation: 'conditional' })`.
   - On successful promise resolution, send payload to `/login-verify` and redirect to dashboard if successful.
   - Ensure the email `<input>` has `autoComplete="username webauthn"`.
2. **Register Passkey Button**:
   - In the `ProfileView` component, add a "Register Passkey" button.
   - Create `registerPasskey()` function to fetch `/register-challenge`, invoke `client.register()`, and post to `/register-verify`.

## 4. Verification & Testing

1. Ensure the `auth-api` compiles correctly with the new WebCrypto-based `@passwordless-id/webauthn` library.
2. Log in with a standard email/password or OAuth flow.
3. Click "Register Passkey" in the profile section, follow the browser prompt, and verify the record is saved in D1.
4. Log out.
5. On the login page, click the email input to trigger the passkey autofill.
6. Complete the prompt and verify successful sign-in.
