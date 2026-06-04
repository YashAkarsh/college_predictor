'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

export default function Markdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ ...props }) => (
          <h1
            style={{
              fontSize: '32px',
              color: 'var(--text-h)',
              marginBottom: '24px',
              borderBottom: '1px solid var(--border)',
              paddingBottom: '12px',
            }}
            {...props}
          />
        ),
        h2: ({ ...props }) => (
          <h2
            style={{
              fontSize: '24px',
              color: 'var(--text-h)',
              marginTop: '40px',
              marginBottom: '16px',
            }}
            {...props}
          />
        ),
        h3: ({ ...props }) => (
          <h3
            style={{
              fontSize: '18px',
              color: 'var(--text-h)',
              marginTop: '32px',
              marginBottom: '12px',
            }}
            {...props}
          />
        ),
        p: ({ ...props }) => (
          <p style={{ marginBottom: '16px', lineHeight: '1.7', opacity: 0.9 }} {...props} />
        ),
        ul: ({ ...props }) => (
          <ul
            style={{ marginBottom: '16px', paddingLeft: '24px', listStyleType: 'disc' }}
            {...props}
          />
        ),
        li: ({ ...props }) => <li style={{ marginBottom: '8px' }} {...props} />,
        code: ({ node, inline, className, children, ...props }: any) => {
          const match = /language-(\w+)/.exec(className || '')
          return !inline && match ? (
            <div
              style={{
                margin: '24px 0',
                borderRadius: '8px',
                overflow: 'hidden',
                border: '1px solid var(--border)',
              }}
            >
              <SyntaxHighlighter
                style={atomDark}
                language={match[1]}
                PreTag="div"
                customStyle={{ margin: 0, background: '#000' }}
                {...props}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            </div>
          ) : (
            <code
              style={{
                background: 'rgba(135, 255, 139, 0.1)',
                color: 'var(--accent)',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '0.9em',
              }}
              {...props}
            >
              {children}
            </code>
          )
        },
        table: ({ ...props }) => (
          <div style={{ overflowX: 'auto', margin: '24px 0' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                border: '1px solid var(--border)',
              }}
              {...props}
            />
          </div>
        ),
        th: ({ ...props }) => (
          <th
            style={{
              background: 'rgba(187, 202, 191, 0.05)',
              padding: '12px',
              textAlign: 'left',
              border: '1px solid var(--border)',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
            {...props}
          />
        ),
        td: ({ ...props }) => (
          <td
            style={{ padding: '12px', border: '1px solid var(--border)', fontSize: '14px' }}
            {...props}
          />
        ),
        a: ({ ...props }) => (
          <a
            style={{ color: 'var(--accent)', textDecoration: 'none' }}
            className="hover:underline"
            {...props}
          />
        ),
        blockquote: ({ ...props }) => (
          <blockquote
            style={{
              borderLeft: '4px solid var(--accent)',
              paddingLeft: '16px',
              margin: '24px 0',
              fontStyle: 'italic',
              opacity: 0.8,
            }}
            {...props}
          />
        ),
        hr: () => (
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '48px 0' }} />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  )
}
