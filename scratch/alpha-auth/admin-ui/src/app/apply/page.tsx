import { getUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import ApplyForm from '@/components/ApplyForm'
import Link from 'next/link'

export const runtime = 'edge'

const ALPHAJEE_LOGO = 'https://alphajee.com/favicon.png'

export default async function ApplyPage() {
  const user = await getUser()

  if (!user.logged_in) {
    redirect('/')
  }

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <div className="logo-section">
        <img src={ALPHAJEE_LOGO} alt="AlphaJEE" className="logo" />
        <h1 className="card-title">Apply for Client ID</h1>
      </div>

      <div className="auth-card">
        <Link href="/" className="back-link">
          ← Back to Dashboard
        </Link>
        <p
          className="card-subtitle"
          style={{ textAlign: 'left', marginBottom: '32px', fontSize: '14px', opacity: 0.7 }}
        >
          Register your application to start using AlphaJEE Auth.
        </p>
        <ApplyForm />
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
