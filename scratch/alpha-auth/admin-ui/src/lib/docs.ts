// We cannot use fs in edge runtime.
// We will use a mapping or dynamic imports if possible,
// but for simplicity and edge compatibility, we'll use a static map
// since there are only a few files.

const docs: Record<string, string> = {
  INTRODUCTION: `# Alpha-Auth Developer Documentation

Welcome to the Alpha-Auth Identity Provider (IdP) documentation. Alpha-Auth is a centralized OAuth2/OIDC compliant authentication service designed for the AlphaJEE startup ecosystem.

## Overview

Alpha-Auth provides a unified identity layer for all AlphaJEE applications (tenants). It handles user registration, login (email and Google), secure session management, and granular student profiling during onboarding.

### Core Philosophy
- **Single Source of Truth**: One user identity (\`alpha_id\`) across all products.
- **Data Isolation**: Authentication is centralized; product-specific data remains in the tenant's database.
- **Edge Native**: Built on Cloudflare Workers for global low-latency.

## Getting Started for Developers

To integrate your application with Alpha-Auth, you will need to follow the standard OAuth2 Authorization Code flow.

### Prerequisites
1. **Client ID**: A unique identifier for your application (e.g., \`prod_anhydro_123\`).
2. **Client Secret**: A secure key used for server-to-server communication.
3. **Redirect URI**: A whitelist of URLs in your application where Alpha-Auth can send users after authentication.

### Key Base URLs
- **Production**: \`https://auth.alphajee.com\`
- **API Version**: \`v1\`
- **Base API Path**: \`https://auth.alphajee.com/api/v1\`

---

## Documentation Index

1. [**OAuth2 Flow Guide**](./OAUTH2_FLOW.md): Step-by-step guide to the login handshake.
2. [**API Reference**](./API_REFERENCE.md): Detailed documentation of all public endpoints.
3. [**Integration Examples**](./EXAMPLES.md): Code snippets for Node.js/React integrations.`,

  API_REFERENCE: `# API Reference (v1)

## Authentication Endpoints

### \`GET /api/v1/authorize\`
Initializes the OAuth2 flow.

- **Parameters**: \`client_id\`, \`redirect_uri\`, \`response_type=code\`, \`state\`.
- **Response**: 302 Redirect to Alpha-Auth UI or Tenant Callback.

---

### \`POST /api/v1/token\`
Exchanges an authorization code for access tokens.

- **Request Body**: Form-encoded (\`grant_type\`, \`code\`, \`client_id\`, \`client_secret\`, \`redirect_uri\`).
- **Response**: 200 OK with \`access_token\`.

---

### \`GET /api/v1/userinfo\`
Retrieves the profile for the authenticated user.

- **Header**: \`Authorization: Bearer <token>\`
- **Response Schema**:
\`\`\`typescript
{
  alpha_id: string; // The universal ecosystem ID
  email: string;
  username: string;
  profile: {
    display_name: string;
    avatar_url: string;
    dob?: string;
  };
  academic: {
    status?: string;
    target_year?: number;
    stream?: string;
    prep_mode?: string;
    coaching?: string;
    batch_schedule?: string;
    secondary_exams?: string[];
  }
}
\`\`\`

---

## Identity Utility Endpoints

### \`POST /api/v1/identity-check\`
Checks if an email is already registered in the ecosystem.

- **Body**: \`{ email: string, turnstile_token: string }\`
- **Response**: \`{ exists: boolean }\`

---

### \`GET /api/v1/check-username\`
Checks if a username is available for a new user.

- **Query**: \`username=cool_user\`
- **Response**: \`{ available: boolean }\`

---

## Error Handling

Alpha-Auth uses standard HTTP status codes:

| Code | Meaning |
| :--- | :--- |
| \`200\` | Success. |
| \`302\` | Redirection required. |
| \`400\` | Invalid request (missing parameters or expired code). |
| \`401\` | Unauthorized (invalid client secret or token). |
| \`404\` | Resource not found. |
| \`500\` | Internal server error. |

Errors are returned in the following JSON format:
\`\`\`json
{ "error": "error_code", "error_description": "Readable message" }
\`\`\``,

  EXAMPLES: `# Integration Examples

## Node.js (Express) Callback Example

This is a conceptual example of how to handle the OAuth2 callback in a Node.js backend.

\`\`\`javascript
const express = require('express');
const axios = require('axios');
const app = express();

const CLIENT_ID = 'your_client_id';
const CLIENT_SECRET = 'your_client_secret';
const REDIRECT_URI = 'https://your-app.com/callback';

app.get('/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).send('Missing code');
  }

  try {
    // 1. Exchange code for Access Token
    const tokenResponse = await axios.post('https://auth.alphajee.com/api/v1/token', 
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI
      })
    );

    const { access_token } = tokenResponse.data;

    // 2. Fetch User Profile
    const userResponse = await axios.get('https://auth.alphajee.com/api/v1/userinfo', {
      headers: { Authorization: \`Bearer \${access_token}\` }
    });

    const userProfile = userResponse.data;

    // 3. Upsert into your local database
    // await db.users.upsert({ alpha_id: userProfile.alpha_id, ... });

    // 4. Create local session
    req.session.userId = userProfile.alpha_id;
    res.redirect('/dashboard');

  } catch (err) {
    console.error('OAuth Error:', err.response?.data || err.message);
    res.status(500).send('Authentication failed');
  }
});
\`\`\`

## React (Frontend) Login Link

To start the login process, simply direct the user to the Alpha-Auth authorize URL.

\`\`\`jsx
const LoginButton = () => {
  const startLogin = () => {
    const baseUrl = 'https://auth.alphajee.com/api/v1/authorize';
    const params = new URLSearchParams({
      client_id: 'your_client_id',
      redirect_uri: 'https://your-app.com/callback',
      response_type: 'code',
      state: 'random_security_string'
    });
    
    window.location.href = \`\${baseUrl}?\${params.toString()}\`;
  };

  return (
    <button onClick={startLogin}>
      Sign in with AlphaJEE
    </button>
  );
};
\`\`\`

## Best Practices

1. **Verify State**: Always generate a random \`state\` string in Step 1 and verify it in Step 3 to prevent CSRF.
2. **Secure Secrets**: Never expose your \`client_secret\` in frontend code. Token exchange must always happen on your backend.
3. **Use alpha_id**: Use the \`alpha_id\` as the primary key/foreign key in your database to link your local user data to the universal identity.`,

  OAUTH2_FLOW: `# OAuth2 Authorization Code Flow

Alpha-Auth uses the standard **Authorization Code Flow**, which is the most secure method for web applications to authenticate users.

## The Handshake Process

### Step 1: Redirect User to Alpha-Auth
Your application redirects the user's browser to the Alpha-Auth authorization endpoint.

**URL**: \`GET https://auth.alphajee.com/api/v1/authorize\`

**Query Parameters**:
| Parameter | Required | Description |
| :--- | :--- | :--- |
| \`client_id\` | Yes | Your registered application ID. |
| \`redirect_uri\` | Yes | Must match one of your whitelisted URIs. |
| \`response_type\` | Yes | Must be \`code\`. |
| \`state\` | No | A random string to prevent CSRF attacks. |

**Example**:
\`\`\`http
GET https://auth.alphajee.com/api/v1/authorize?client_id=anhydro&redirect_uri=https://anhydro.com/callback&response_type=code&state=xyz123
\`\`\`

---

### Step 2: User Authenticates
Alpha-Auth handles the login/registration. If the user is not logged in, they see the Sign-In/Up UI. If they haven't completed onboarding, they are guided through the 7-step profiling wizard.

---

### Step 3: Receive the Authorization Code
Once authenticated, Alpha-Auth redirects the user back to your \`redirect_uri\` with a short-lived \`code\` (valid for 10 minutes).

**Example**:
\`\`\`http
GET https://anhydro.com/callback?code=auth_code_abc123&state=xyz123
\`\`\`

---

### Step 4: Exchange Code for Access Token
Your **Backend** (server-to-server) must now exchange this code for a JWT Access Token.

**URL**: \`POST https://auth.alphajee.com/api/v1/token\`
**Content-Type**: \`application/x-www-form-urlencoded\`

**Body Parameters**:
| Parameter | Description |
| :--- | :--- |
| \`grant_type\` | Must be \`authorization_code\`. |
| \`code\` | The code received in Step 3. |
| \`client_id\` | Your application ID. |
| \`client_secret\` | Your secure secret key. |
| \`redirect_uri\` | Must be the same URI used in Step 1. |

**Response**:
\`\`\`json
{
  "access_token": "eyJhbGci...",
  "token_type": "Bearer",
  "expires_in": 3600
}
\`\`\`

---

### Step 5: Retrieve User Profile
Use the \`access_token\` to fetch the user's universal profile.

**URL**: \`GET https://auth.alphajee.com/api/v1/userinfo\`
**Header**: \`Authorization: Bearer <access_token>\`

**Response**:
\`\`\`json
{
  "alpha_id": "usr_...",
  "email": "user@example.com",
  "username": "alexjee",
  "profile": {
    "display_name": "Alex Jee",
    "avatar_url": "...",
    "dob": "2008-01-01"
  },
  "academic": {
    "status": "Class 12th",
    "target_year": 2027,
    "stream": "JEE Main + Advanced",
    "prep_mode": "Online Coaching",
    "coaching": "Physics Wallah (PW)",
    "batch_schedule": "Evening"
  }
}
\`\`\``,
}

export async function getDocContent(slug: string): Promise<string | null> {
  return docs[slug.toUpperCase()] || null
}

export function getAllDocSlugs(): string[] {
  return Object.keys(docs).map((key) => key.toLowerCase())
}
