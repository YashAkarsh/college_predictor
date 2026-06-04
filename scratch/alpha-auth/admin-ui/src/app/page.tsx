import { getUser } from '@/lib/auth'
import { getMyClients, getAllClients } from '@/lib/api'
import { User, OAuthClient } from '@/types'
import Link from 'next/link'
import AdminActionBtn from '@/components/AdminActionBtn'
import { headers } from 'next/headers'
import CopyButton from '@/components/CopyButton'

export const runtime = 'edge'

const ALPHAJEE_LOGO = 'https://alphajee.com/favicon.png'

export default async function Dashboard() {
  const user = await getUser()
  const headersList = await headers()
  const host = headersList.get('host') || 'admin.alphajee.com'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  const redirectUri = `${protocol}://${host}/callback`

  if (!user.logged_in) {
    return (
      <div className="container">
        <div className="auth-card" style={{ maxWidth: '480px' }}>
          <div className="logo-section">
            <img src={ALPHAJEE_LOGO} alt="AlphaJEE" className="logo" />
            <h1 className="card-title">AlphaJEE Admin</h1>
            <p className="card-subtitle">Manage your OAuth applications</p>
          </div>

          <div style={{ marginTop: '24px' }}>
            <a
              href={`https://auth.alphajee.com/api/v1/authorize?client_id=admin-panel&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`}
              style={{ textDecoration: 'none' }}
            >
              <button>Sign in with AlphaJEE</button>
            </a>
            <p
              className="card-subtitle"
              style={{ fontSize: '12px', marginTop: '16px', opacity: 0.6 }}
            >
              Note: You must be logged in at auth.alphajee.com
            </p>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  const myClients = await getMyClients()
  const isAdmin = user.email === 'dikshitrj@alphajee.com'
  const allClients = isAdmin ? await getAllClients() : []

  return (
    <div className="container" style={{ maxWidth: '1000px' }}>
      <div className="logo-section">
        <img src={ALPHAJEE_LOGO} alt="AlphaJEE" className="logo" />
        <h1 className="card-title">Developer Dashboard</h1>
        <div className="user-indicator">
          Logged in as <strong>{user.profile?.display_name || user.email}</strong>
        </div>
      </div>

      <div className="auth-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '32px',
          }}
        >
          <h2 style={{ fontSize: '20px' }}>My Applications</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link href="/docs" style={{ textDecoration: 'none', width: 'auto' }}>
              <button
                className="secondary"
                style={{ width: 'auto', padding: '10px 20px', fontSize: '14px' }}
              >
                Docs
              </button>
            </Link>
            <Link href="/apply" style={{ textDecoration: 'none', width: 'auto' }}>
              <button style={{ width: 'auto', padding: '10px 20px', fontSize: '14px' }}>
                + New Application
              </button>
            </Link>
          </div>
        </div>

        <div className="grid-layout">
          {myClients.map((client) => (
            <ClientCard key={client.client_id} client={client} />
          ))}
          {myClients.length === 0 && (
            <div
              style={{
                gridColumn: '1/-1',
                padding: '60px',
                textAlign: 'center',
                border: '1px dashed var(--input-border)',
                borderRadius: '12px',
              }}
            >
              <p style={{ opacity: 0.6 }}>You haven't created any applications yet.</p>
            </div>
          )}
        </div>
      </div>

      {isAdmin && (
        <div className="auth-card admin-section">
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ color: '#ff4d4d', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '12px',
                  background: 'rgba(255, 77, 77, 0.1)',
                  padding: '4px 8px',
                  borderRadius: '4px',
                }}
              >
                ADMIN
              </span>
              Global Management
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {allClients.map((client) => (
              <div
                key={client.client_id}
                className="client-item"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-h)' }}>
                    {client.client_name}
                  </span>
                  <span style={{ fontSize: '12px', opacity: 0.6 }}>Owner: {client.owner_id}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <span className={`status-badge status-${client.status}`}>{client.status}</span>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {client.status === 'pending' && (
                      <>
                        <AdminActionBtn
                          clientId={client.client_id}
                          action="approved"
                          label="Approve"
                        />
                        <AdminActionBtn
                          clientId={client.client_id}
                          action="rejected"
                          label="Reject"
                          style={{ background: '#ff4d4d', color: '#fff' }}
                        />
                      </>
                    )}
                    {client.status === 'approved' && (
                      <AdminActionBtn
                        clientId={client.client_id}
                        action="revoked"
                        label="Revoke"
                        style={{ background: '#666', color: '#fff' }}
                      />
                    )}
                    {(client.status === 'rejected' || client.status === 'revoked') && (
                      <AdminActionBtn
                        clientId={client.client_id}
                        action="approved"
                        label="Re-Approve"
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}

function ClientCard({ client }: { client: OAuthClient }) {
  return (
    <div className="client-item">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <h3 style={{ fontSize: '18px' }}>{client.client_name}</h3>
        <span className={`status-badge status-${client.status}`}>{client.status}</span>
      </div>

      <p style={{ fontSize: '14px', opacity: 0.8, minHeight: '40px' }}>
        {client.description || 'No description provided.'}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: 'auto' }}>
        {client.status === 'approved' ? (
          <>
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '4px',
                }}
              >
                <label style={{ fontSize: '10px', opacity: 0.5 }}>Client ID</label>
                <CopyButton text={client.client_id} />
              </div>
              <code style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {client.client_id}
              </code>
            </div>
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '4px',
                }}
              >
                <label style={{ fontSize: '10px', opacity: 0.5 }}>Client Secret</label>
                <CopyButton text={client.client_secret_hash} />
              </div>
              <code style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {client.client_secret_hash}
              </code>
            </div>
          </>
        ) : (
          <div
            style={{
              padding: '12px',
              background: 'rgba(187, 202, 191, 0.05)',
              borderRadius: '8px',
              border: '1px dashed var(--border)',
            }}
          >
            <p style={{ fontSize: '11px', opacity: 0.6, margin: 0, textAlign: 'center' }}>
              Credentials will be visible once approved
            </p>
          </div>
        )}

        <Link
          href={`/edit/${client.client_id}`}
          className="back-link"
          style={{ fontSize: '12px', margin: 0 }}
        >
          Manage Details →
        </Link>
      </div>
    </div>
  )
}

function Footer() {
  return (
    <div className="footer-info">
      <span>© {new Date().getFullYear()} Meritverse Private Limited · AlphaJEE</span>
      <div style={{ display: 'flex', gap: '24px', opacity: 0.6 }}>
        <span>Privacy Policy</span>
        <span>Terms of Service</span>
        <span>Support</span>
      </div>
    </div>
  )
}
