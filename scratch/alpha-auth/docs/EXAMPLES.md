# Integration Examples

## Node.js (Express) Callback Example

This is a conceptual example of how to handle the OAuth2 callback in a Node.js backend.

```javascript
const express = require('express')
const axios = require('axios')
const app = express()

const CLIENT_ID = 'your_client_id'
const CLIENT_SECRET = 'your_client_secret'
const REDIRECT_URI = 'https://your-app.com/callback'

app.get('/callback', async (req, res) => {
  const { code } = req.query

  if (!code) {
    return res.status(400).send('Missing code')
  }

  try {
    // 1. Exchange code for Access Token
    const tokenResponse = await axios.post(
      'https://auth.alphajee.com/api/v1/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
      })
    )

    const { access_token } = tokenResponse.data

    // 2. Fetch User Profile
    const userResponse = await axios.get('https://auth.alphajee.com/api/v1/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` },
    })

    const userProfile = userResponse.data

    // 3. Upsert into your local database
    // await db.users.upsert({ alpha_id: userProfile.alpha_id, ... });

    // 4. Create local session
    req.session.userId = userProfile.alpha_id
    res.redirect('/dashboard')
  } catch (err) {
    console.error('OAuth Error:', err.response?.data || err.message)
    res.status(500).send('Authentication failed')
  }
})
```

## React (Frontend) Login Link

To start the login process, simply direct the user to the Alpha-Auth authorize URL.

```jsx
const LoginButton = () => {
  const startLogin = () => {
    const baseUrl = 'https://auth.alphajee.com/api/v1/authorize'
    const params = new URLSearchParams({
      client_id: 'your_client_id',
      redirect_uri: 'https://your-app.com/callback',
      response_type: 'code',
      state: 'random_security_string',
    })

    window.location.href = `${baseUrl}?${params.toString()}`
  }

  return <button onClick={startLogin}>Sign in with AlphaJEE</button>
}
```

## Best Practices

1. **Verify State**: Always generate a random `state` string in Step 1 and verify it in Step 3 to prevent CSRF.
2. **Secure Secrets**: Never expose your `client_secret` in frontend code. Token exchange must always happen on your backend.
3. **Use alpha_id**: Use the `alpha_id` as the primary key/foreign key in your database to link your local user data to the universal identity.
