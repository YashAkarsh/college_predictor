# OAuth2 Authorization Code Flow

Alpha-Auth uses the standard **Authorization Code Flow**, which is the most secure method for web applications to authenticate users.

## The Handshake Process

### Step 1: Redirect User to Alpha-Auth

Your application redirects the user's browser to the Alpha-Auth authorization endpoint.

**URL**: `GET https://auth.alphajee.com/api/v1/authorize`

**Query Parameters**:
| Parameter | Required | Description |
| :--- | :--- | :--- |
| `client_id` | Yes | Your registered application ID. |
| `redirect_uri` | Yes | Must match one of your whitelisted URIs. |
| `response_type` | Yes | Must be `code`. |
| `state` | No | A random string to prevent CSRF attacks. |

**Example**:

```http
GET https://auth.alphajee.com/api/v1/authorize?client_id=anhydro&redirect_uri=https://anhydro.com/callback&response_type=code&state=xyz123
```

---

### Step 2: User Authenticates

Alpha-Auth handles the login/registration. If the user is not logged in, they see the Sign-In/Up UI. If they haven't completed onboarding, they are guided through the 7-step profiling wizard.

---

### Step 3: Receive the Authorization Code

Once authenticated, Alpha-Auth redirects the user back to your `redirect_uri` with a short-lived `code` (valid for 10 minutes).

**Example**:

```http
GET https://anhydro.com/callback?code=auth_code_abc123&state=xyz123
```

---

### Step 4: Exchange Code for Access Token

Your **Backend** (server-to-server) must now exchange this code for a JWT Access Token.

**URL**: `POST https://auth.alphajee.com/api/v1/token`
**Content-Type**: `application/x-www-form-urlencoded`

**Body Parameters**:
| Parameter | Description |
| :--- | :--- |
| `grant_type` | Must be `authorization_code`. |
| `code` | The code received in Step 3. |
| `client_id` | Your application ID. |
| `client_secret` | Your secure secret key. |
| `redirect_uri` | Must be the same URI used in Step 1. |

**Response**:

```json
{
  "access_token": "eyJhbGci...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

---

### Step 5: Retrieve User Profile

Use the `access_token` to fetch the user's universal profile.

**URL**: `GET https://auth.alphajee.com/api/v1/userinfo`
**Header**: `Authorization: Bearer <access_token>`

**Response**:

```json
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
```
