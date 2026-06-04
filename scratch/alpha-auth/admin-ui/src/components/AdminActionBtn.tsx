'use client'

import React from 'react'

export default function AdminActionBtn({
  clientId,
  action,
  label,
  style,
}: {
  clientId: string
  action: string
  label: string
  style?: React.CSSProperties
}) {
  const handleAction = async () => {
    if (!confirm(`Are you sure you want to ${label.toLowerCase()} this client?`)) return

    try {
      const res = await fetch('/api/admin/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: clientId, status: action }),
      })
      if (res.ok) window.location.reload()
      else alert('Failed to update status')
    } catch (e) {
      console.error(e)
      alert('Error performing action')
    }
  }

  return (
    <button
      onClick={handleAction}
      style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', boxShadow: 'none', ...style }}
    >
      {label}
    </button>
  )
}
