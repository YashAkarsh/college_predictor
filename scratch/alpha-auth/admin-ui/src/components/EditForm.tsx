'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OAuthClient } from '@/types'

export default function EditForm({ client }: { client: OAuthClient }) {
  const [name, setName] = useState(client.client_name)
  const [description, setDescription] = useState(client.description || '')
  const [websiteUrl, setWebsiteUrl] = useState(client.website_url || '')
  const [redirectUris, setRedirectUris] = useState(client.allowed_redirect_uris.join('\n'))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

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
      const res = await fetch('/api/admin/update-client', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: client.client_id,
          data: {
            client_name: name,
            description,
            website_url: websiteUrl,
            allowed_redirect_uris: uris,
          },
        }),
      })

      const data = await res.json()
      if (res.ok) {
        setSuccess(true)
        router.refresh()
      } else {
        setError(data.error || 'Failed to update details')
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
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="form-group">
        <label>Website URL</label>
        <input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} />
      </div>

      <div className="form-group">
        <label>Description</label>
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="form-group">
        <label>Redirect URIs (One per line)</label>
        <textarea
          required
          rows={4}
          value={redirectUris}
          onChange={(e) => setRedirectUris(e.target.value)}
          style={{ fontWeight: 'normal' }}
        />
      </div>

      {error && <p className="error">{error}</p>}
      {success && (
        <p className="success-msg" style={{ textAlign: 'center' }}>
          Changes saved successfully!
        </p>
      )}

      <div style={{ marginTop: '12px' }}>
        <button type="submit" disabled={loading}>
          {loading ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}
