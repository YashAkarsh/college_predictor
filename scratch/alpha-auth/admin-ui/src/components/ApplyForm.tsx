'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function ApplyForm() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [redirectUris, setRedirectUris] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const uris = redirectUris
      .split('\n')
      .map((u) => u.trim())
      .filter((u) => u !== '')
    if (uris.length === 0) {
      setError('At least one redirect URI is required')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/admin/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          website_url: websiteUrl,
          redirect_uris: uris,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        router.push('/')
        router.refresh()
      } else {
        setError(data.error || 'Failed to submit application')
      }
    } catch (err) {
      console.error(err)
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="form-group">
        <label>Application Name</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. My Study App"
        />
      </div>

      <div className="form-group">
        <label>Website URL (Optional)</label>
        <input
          type="url"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          placeholder="https://myapp.com"
        />
      </div>

      <div className="form-group">
        <label>Description</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="A brief summary of your project..."
        />
      </div>

      <div className="form-group">
        <label>Redirect URIs (One per line)</label>
        <p
          className="card-subtitle"
          style={{ fontSize: '11px', textAlign: 'left', opacity: 0.6, marginBottom: '4px' }}
        >
          Exact URLs where AlphaJEE will redirect users after login.
        </p>
        <textarea
          required
          rows={3}
          value={redirectUris}
          onChange={(e) => setRedirectUris(e.target.value)}
          placeholder="https://myapp.com/api/auth/callback"
          style={{ fontWeight: 'normal' }}
        />
      </div>

      {error && <p className="error">{error}</p>}

      <div style={{ marginTop: '12px' }}>
        <button type="submit" disabled={loading}>
          {loading ? 'Submitting Application...' : 'Create Application'}
        </button>
      </div>
    </form>
  )
}
