# API Reference (v1)

## Authentication Endpoints

### `GET /api/v1/authorize`

Initializes the OAuth2 flow.

- **Parameters**: `client_id`, `redirect_uri`, `response_type=code`, `state`.
- **Response**: 302 Redirect to Alpha-Auth UI or Tenant Callback.

---

### `POST /api/v1/token`

Exchanges an authorization code for access tokens.

- **Request Body**: Form-encoded (`grant_type`, `code`, `client_id`, `client_secret`, `redirect_uri`).
- **Response**: 200 OK with `access_token`.

---

### `GET /api/v1/userinfo`

Retrieves the profile for the authenticated user.

- **Header**: `Authorization: Bearer <token>`
- **Response Schema**:

```typescript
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
```

---

## Identity Utility Endpoints

### `POST /api/v1/identity-check`

Checks if an email is already registered in the ecosystem.

- **Body**: `{ email: string, turnstile_token: string }`
- **Response**: `{ exists: boolean }`

---

### `GET /api/v1/check-username`

Checks if a username is available for a new user.

- **Query**: `username=cool_user`
- **Response**: `{ available: boolean }`

---

## Error Handling

Alpha-Auth uses standard HTTP status codes:

| Code  | Meaning                                               |
| :---- | :---------------------------------------------------- |
| `200` | Success.                                              |
| `302` | Redirection required.                                 |
| `400` | Invalid request (missing parameters or expired code). |
| `401` | Unauthorized (invalid client secret or token).        |
| `404` | Resource not found.                                   |
| `500` | Internal server error.                                |

Errors are returned in the following JSON format:

```json
{ "error": "error_code", "error_description": "Readable message" }
```
