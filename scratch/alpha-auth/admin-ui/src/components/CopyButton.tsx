'use client'

import { useState } from 'react'

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  return (
    <button
      onClick={handleCopy}
      type="button"
      style={{
        width: 'auto',
        padding: '2px 8px',
        fontSize: '10px',
        marginLeft: '8px',
        background: copied ? 'var(--accent)' : 'rgba(187, 202, 191, 0.1)',
        color: copied ? 'var(--accent-text)' : 'var(--text)',
        border: '1px solid var(--border)',
        boxShadow: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        height: '20px',
        borderRadius: '4px',
      }}
    >
      {copied ? 'COPIED!' : 'COPY'}
    </button>
  )
}
