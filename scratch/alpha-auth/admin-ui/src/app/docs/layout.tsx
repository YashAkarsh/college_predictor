import { getAllDocSlugs } from '@/lib/docs'
import Link from 'next/link'

const ALPHAJEE_LOGO = 'https://alphajee.com/favicon.png'

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const slugs = getAllDocSlugs()
  const sortedSlugs = ['introduction', ...slugs.filter((s) => s !== 'introduction').sort()]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Sidebar */}
      <aside
        style={{
          width: '280px',
          borderRight: '1px solid var(--border)',
          padding: '40px 24px',
          height: '100vh',
          position: 'sticky',
          top: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '40px',
          background: 'var(--card-bg)',
        }}
      >
        <Link
          href="/"
          style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '12px' }}
        >
          <img src={ALPHAJEE_LOGO} alt="AlphaJEE" style={{ width: '32px', height: '32px' }} />
          <span
            style={{
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--text-h)',
              letterSpacing: '-0.5px',
            }}
          >
            Admin Panel
          </span>
        </Link>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label
            style={{
              fontSize: '10px',
              color: 'var(--secondary-text)',
              letterSpacing: '1px',
              marginBottom: '8px',
            }}
          >
            DOCUMENTATION
          </label>
          {sortedSlugs.map((slug) => (
            <Link
              key={slug}
              href={`/docs/${slug}`}
              style={{
                padding: '10px 16px',
                borderRadius: '8px',
                textDecoration: 'none',
                color: 'var(--text)',
                fontSize: '14px',
                fontWeight: 500,
                transition: 'all 0.2s',
                textTransform: 'capitalize',
                background: 'transparent',
              }}
              className="hover:bg-[rgba(187,202,191,0.05)] hover:text-white"
            >
              {slug.replace(/_/g, ' ')}
            </Link>
          ))}

          <div
            style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}
          >
            <Link
              href="/"
              style={{ color: 'var(--accent)', fontSize: '13px', textDecoration: 'none' }}
              className="hover:underline"
            >
              ← Return to Dashboard
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '60px 80px', maxWidth: '900px' }}>{children}</main>
    </div>
  )
}
