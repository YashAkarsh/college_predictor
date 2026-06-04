import { getUser } from '@/lib/auth'
import { getMyClients, getAllClients } from '@/lib/api'
import { redirect } from 'next/navigation'
import EditForm from '@/components/EditForm'
import Link from 'next/link'
import CopyButton from '@/components/CopyButton'

export const runtime = 'edge'

const ALPHAJEE_LOGO = 'https://alphajee.com/favicon.png'

export default async function EditPage({ params }: { params: Promise<{ clientId: string }> }) {
  const user = await getUser()

  if (!user.logged_in) {
    redirect('/')
  }

  const resolvedParams = await params
  const isAdmin = user.email === 'dikshitrj@alphajee.com'
  const clients = isAdmin ? await getAllClients() : await getMyClients()
  const client = clients.find((c) => c.client_id === resolvedParams.clientId)

  if (!client) {
    return (
      <div className="container">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h2 className="card-title">Client not found</h2>
          <Link href="/" className="back-link" style={{ marginTop: '16px' }}>
            Return to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <div className="logo-section">
        <img src={ALPHAJEE_LOGO} alt="AlphaJEE" className="logo" />
        <h1 className="card-title">Edit Application</h1>
      </div>

      <div className="auth-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <Link href="/" className="back-link" style={{ margin: 0 }}>
            ← Back
          </Link>
          <span className={`status-badge status-${client.status}`}>{client.status}</span>
        </div>

        <div
          style={{ marginBottom: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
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
                <code style={{ display: 'block', fontSize: '12px' }}>{client.client_id}</code>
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
                <code style={{ display: 'block', fontSize: '12px' }}>
                  {client.client_secret_hash}
                </code>
              </div>
            </>
          ) : (
            <div
              style={{
                padding: '16px',
                background: 'rgba(187, 202, 191, 0.05)',
                borderRadius: '8px',
                border: '1px dashed var(--border)',
                textAlign: 'center',
              }}
            >
              <p style={{ fontSize: '13px', opacity: 0.7, margin: 0 }}>
                Your Client ID and Secret will be generated here once the application is approved.
              </p>
            </div>
          )}
        </div>

        <EditForm client={client} />
      </div>

      <Footer />
    </div>
  )
}

function Footer() {
  return (
    <div className="footer-info">
      <span>© {new Date().getFullYear()} Meritverse Private Limited · AlphaJEE</span>
    </div>
  )
}
