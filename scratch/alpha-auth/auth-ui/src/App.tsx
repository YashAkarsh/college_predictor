import { useState, useEffect } from 'react'
import { client } from '@passwordless-id/webauthn'
import './App.css'

type OnboardingData = {
  phone: string
  country_code: string
  username: string
  dob: string
  country: string
  state: string
  city: string
  academic_status: string
  target_year: number
  stream: string
  prep_mode: string
  coaching: string
  coaching_other: string
  batch_schedule: string
  secondary_exams: string[]
  secondary_other: string
  found_via: string
  primary_goal: string
}

type AuthStep = 'email' | 'password' | 'register' | 'otp' | 'forgot_password' | 'profile'

const COACHING_OPTIONS = [
  'Allen',
  'Resonance',
  'FIITJEE',
  'Sri Chaitanya',
  'Narayana',
  'Physics Wallah (PW)',
  'Unacademy',
  'Vedantu',
  'Other',
]

const EXAM_OPTIONS = [
  'BITSAT',
  'VITEEE',
  'MHT-CET',
  'WBJEE',
  'COMEDK',
  'KCET',
  'CBSE/ISC Boards',
  'Other',
]

const ALPHAJEE_LOGO = 'https://alphajee.com/favicon.png'

function App() {
  const [email, setEmail] = useState('')
  const [authStep, setAuthStep] = useState<AuthStep>('email')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [otp, setOtp] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [user, setUser] = useState<{
    email: string
    username?: string
    profile: { display_name: string }
    onboarding: { completed: boolean }
  } | null>(null)
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [otpVerified, setOtpVerified] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [isInitialSetup, setIsInitialSetup] = useState(false)

  const queryParams = new URLSearchParams(window.location.search)
  const returnTo = queryParams.get('return_to')
  const forceOnboarding = queryParams.get('onboarding') === 'true'

  // Onboarding State
  const [onboarding, setOnboarding] = useState(forceOnboarding)
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState<OnboardingData>({
    phone: '',
    country_code: '+91',
    username: '',
    dob: '',
    country: '',
    state: '',
    city: '',
    academic_status: '',
    target_year: new Date().getFullYear() + 1,
    stream: '',
    prep_mode: '',
    coaching: '',
    coaching_other: '',
    batch_schedule: '',
    secondary_exams: [],
    secondary_other: '',
    found_via: '',
    primary_goal: '',
  })
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null)

  // Location lists
  const [countries, setCountries] = useState<string[]>([])
  const [states, setStates] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/v1/me')
        const data = await res.json()
        if (data.logged_in) {
          setUser(data)
          if (!data.onboarding.completed) {
            setOnboarding(true)
            // Pre-fill username if available from backend (e.g. from Google login)
            if (data.username) {
              setFormData((prev) => ({ ...prev, username: data.username }))
            }
          } else {
            setAuthStep('profile')
            // Pre-fill form data for profile editing
            setFormData((prev) => ({
              ...prev,
              username: data.username || '',
              displayName: data.profile.display_name || '',
              phone: data.profile.phone?.slice(data.profile.phone.startsWith('+91') ? 3 : 0) || '',
              country_code: data.profile.phone?.startsWith('+91') ? '+91' : '+91', // Default or parse
              dob: data.profile.dob || '',
              country: data.profile.country || '',
              state: data.profile.state || '',
              city: data.profile.city || '',
              academic_status: data.academic.status || '',
              target_year: data.academic.target_year || new Date().getFullYear() + 1,
              stream: data.academic.stream || '',
              prep_mode: data.academic.prep_mode || '',
              coaching: COACHING_OPTIONS.includes(data.academic.coaching)
                ? data.academic.coaching
                : data.academic.coaching
                  ? 'Other'
                  : '',
              coaching_other: COACHING_OPTIONS.includes(data.academic.coaching)
                ? ''
                : data.academic.coaching || '',
              batch_schedule: data.academic.batch_schedule || '',
              secondary_exams: data.academic.secondary_exams || [],
              found_via: data.onboarding.found_via || '',
              primary_goal: data.onboarding.primary_goal || '',
            }))
            if (data.profile.display_name) setDisplayName(data.profile.display_name)
          }
        }
      } catch {
        console.error('Failed to fetch user')
      }
    }
    fetchUser()
  }, [])

  useEffect(() => {
    // Fetch all countries on mount
    const fetchCountries = async () => {
      try {
        const res = await fetch('https://countriesnow.space/api/v0.1/countries')
        const data = await res.json()
        if (data.data) {
          setCountries(data.data.map((c: { country: string }) => c.country).sort())
        }
      } catch {
        console.error('Failed to fetch countries')
      }
    }
    fetchCountries()
  }, [])

  useEffect(() => {
    if (authStep === 'email' && !onboarding && !success) {
      const timer = setTimeout(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ts = (window as any).turnstile
        if (ts) {
          try {
            ts.render('#turnstile-container', {
              sitekey: '0x4AAAAAADXWV3vwBAd43etR',
              theme: 'dark',
              callback: (token: string) => {
                setTurnstileToken(token)
              },
              'error-callback': () => {
                setError('Turnstile verification failed to load. Please refresh.')
              },
            })
          } catch (e) {
            console.error('Turnstile render error:', e)
          }
        }
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [authStep, onboarding, success])

  useEffect(() => {
    if (onboarding && step === 1) {
      // Auto-detect location early
      const fetchLocation = async () => {
        try {
          const res = await fetch('https://ipapi.co/json/')
          const data = await res.json()
          setFormData((prev) => ({
            ...prev,
            country: prev.country || data.country_name || '',
            state: prev.state || data.region || '',
            city: prev.city || data.city || '',
            country_code:
              prev.country_code === '+91' ? data.country_calling_code || '+91' : prev.country_code,
          }))
        } catch {
          console.error('Failed to detect location')
        }
      }
      fetchLocation()
    }
  }, [onboarding, step])

  useEffect(() => {
    if (!formData.country) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStates([])
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCities([])
      return
    }

    const fetchStates = async () => {
      try {
        const res = await fetch('https://countriesnow.space/api/v0.1/countries/states', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ country: formData.country }),
        })
        const data = await res.json()
        if (data.data && data.data.states) {
          setStates(data.data.states.map((s: { name: string }) => s.name).sort())
        } else {
          setStates([])
        }
      } catch {
        console.error('Failed to fetch states')
        setStates([])
      }
    }
    fetchStates()
  }, [formData.country])

  useEffect(() => {
    if (!formData.country || !formData.state) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCities([])
      return
    }

    const fetchCities = async () => {
      try {
        const res = await fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ country: formData.country, state: formData.state }),
        })
        const data = await res.json()
        if (data.data) {
          setCities((data.data as string[]).sort())
        } else {
          setCities([])
        }
      } catch {
        console.error('Failed to fetch cities')
        setCities([])
      }
    }
    fetchCities()
  }, [formData.country, formData.state])

  useEffect(() => {
    const checkUsername = async () => {
      if (formData.username.length >= 3) {
        try {
          const res = await fetch(
            `/api/v1/check-username?username=${encodeURIComponent(formData.username)}`
          )
          const data = await res.json()
          setUsernameAvailable(data.available)
        } catch {
          console.error('Failed to check username')
        }
      } else {
        setUsernameAvailable(null)
      }
    }
    const timer = setTimeout(checkUsername, 500)
    return () => clearTimeout(timer)
  }, [formData.username])

  const isValidEmail = (e: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  }

  const registerPasskey = async (quiet = false) => {
    if (!quiet) setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/v1/passkey/register-challenge', { method: 'POST' })
      if (!res.ok) throw new Error('Unauthorized')
      const { challenge, user: userEmail } = await res.json()

      const registration = await client.register({
        challenge,
        user: userEmail,
        discoverable: 'preferred',
      })

      const verifyRes = await fetch('/api/v1/passkey/register-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registration),
      })

      if (verifyRes.ok) {
        if (!quiet) alert('Passkey registered successfully!')
      } else {
        const data = await verifyRes.json()
        if (!quiet) setError(data.error || 'Failed to verify passkey')
      }
    } catch (err: any) {
      console.error(err)
      if (!quiet) setError('Passkey registration failed')
    } finally {
      if (!quiet) setLoading(false)
    }
  }

  const handleAuthSuccess = async (data: any) => {
    // Automatically register passkey if user doesn't have one and browser supports it
    if (!data.has_passkeys) {
      const isAvailable = await client.isAvailable()
      if (isAvailable) {
        await registerPasskey(true)
      }
    }

    if (!data.onboarding_completed) {
      setOnboarding(true)
    } else if (returnTo) {
      window.location.href = `/api/v1/authorize${returnTo}`
    } else {
      setSuccess(true)
    }
  }

  useEffect(() => {
    if (authStep === 'email' && !onboarding && !success) {
      const initPasskeyAutofill = async () => {
        try {
          // Check if browser handles conditional autofill UI
          const isAvailable = await window.PublicKeyCredential?.isConditionalMediationAvailable?.()
          if (!isAvailable) return

          const res = await fetch('/api/v1/passkey/login-challenge', { method: 'POST' })
          if (!res.ok) return
          const { challenge, challengeId } = await res.json()

          const authentication = await client.authenticate({
            challenge,
            autocomplete: true,
            userVerification: 'required',
          })

          const verifyRes = await fetch('/api/v1/passkey/login-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...authentication, challengeId }),
          })

          const data = await verifyRes.json()
          if (data.success) {
            await handleAuthSuccess(data)
          } else {
            setError(data.error || 'Passkey verification failed')
          }
        } catch (err: any) {
          // 'NotAllowedError' or 'AbortError' typically means the user ignored it or cancelled
          if (err.name !== 'NotAllowedError' && err.name !== 'AbortError') {
            console.error('Passkey conditional UI error:', err)
          }
        }
      }
      initPasskeyAutofill()
    }
  }, [authStep, onboarding, success, returnTo])

  const handleEmailNext = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValidEmail(email) || !turnstileToken) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/v1/identity-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstile_token: turnstileToken }),
      })
      const data = await res.json()
      if (res.ok) {
        if (data.exists && !data.has_password) {
          setIsInitialSetup(true)
          setError(
            'Your account was created using another login method. We have sent a verification code to your email ID.'
          )
          handleForgotPasswordRequest()
          return
        }
        setIsInitialSetup(false)
        setAuthStep(data.exists ? 'password' : 'register')
      } else {
        setError(data.error || 'Verification failed')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((window as any).turnstile) (window as any).turnstile.reset()
        setTurnstileToken(null)
      }
    } catch {
      setError('Connection failed')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPasswordRequest = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/v1/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (data.success) {
        setAuthStep('forgot_password')
        setOtpVerified(false)
        setPassword('')
        setConfirmPassword('')
        setOtp('')
      } else {
        setError(data.error || 'Failed to send verification code')
      }
    } catch {
      setError('Connection failed')
    } finally {
      setLoading(false)
    }
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (authStep === 'password') {
      setLoading(true)
      try {
        const res = await fetch('/api/v1/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
        const data = await res.json()
        if (data.success) {
          await handleAuthSuccess(data)
        } else {
          setError(data.error || 'Invalid credentials')
        }
      } catch {
        setError('Connection failed')
      } finally {
        setLoading(false)
      }
    } else if (authStep === 'register') {
      if (!termsAccepted) {
        setError('You must accept the terms and conditions')
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match')
        return
      }

      setLoading(true)
      try {
        const res = await fetch('/api/v1/otp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        })
        const data = await res.json()
        if (data.success) {
          setAuthStep('otp')
        } else {
          setError(data.error || 'Failed to send verification code')
        }
      } catch {
        setError('Connection failed')
      } finally {
        setLoading(false)
      }
    } else if (authStep === 'forgot_password') {
      if (!otpVerified) {
        if (otp.length !== 6) {
          setError('Please enter the 6-digit verification code')
          return
        }

        setLoading(true)
        try {
          const res = await fetch('/api/v1/otp/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp, check_only: true }),
          })
          const data = await res.json()
          if (data.success) {
            setOtpVerified(true)
            setError('') // Clear any previous error
          } else {
            setError(data.error || 'Invalid or expired code')
          }
        } catch {
          setError('Connection failed')
        } finally {
          setLoading(false)
        }
        return
      }

      if (password.length < 8) {
        setError('Password must be at least 8 characters long')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match')
        return
      }

      setLoading(true)
      try {
        const res = await fetch('/api/v1/password/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, otp, password }),
        })
        const data = await res.json()
        if (data.success) {
          setAuthStep('password')
          setPassword('')
          setConfirmPassword('')
          setOtp('')
          setOtpVerified(false)
          setError('Password reset successful! Please sign in with your new password.')
        } else {
          setError(data.error || 'Failed to reset password')
        }
      } catch {
        setError('Connection failed')
      } finally {
        setLoading(false)
      }
    }
  }

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/v1/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, password, display_name: displayName }),
      })
      const data = await res.json()
      if (data.success) {
        // Pre-generate username
        if (displayName) {
          const parts = displayName.trim().split(/\s+/)
          const generated = (
            parts[0] +
            parts
              .slice(1)
              .map((p) => p[0])
              .join('')
          )
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '')
          setFormData((prev) => ({ ...prev, username: generated }))
        }
        await handleAuthSuccess(data)
      } else {
        setError(data.error || 'Invalid code')
      }
    } catch {
      setError('Connection failed')
    } finally {
      setLoading(false)
    }
  }

  const handleOtpChange = (value: string, index: number) => {
    // Handle paste or autofill (where value length > 1)
    if (value.length > 1) {
      const pastedOtp = value.slice(0, 6).replace(/[^0-9]/g, '')
      setOtp(pastedOtp)
      const nextIdx = Math.min(pastedOtp.length, 5)
      document.getElementById(`otp-${nextIdx}`)?.focus()
      return
    }

    const newOtp = otp.split('')
    newOtp[index] = value
    const combined = newOtp.join('')
    setOtp(combined)

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`)
      nextInput?.focus()
    }
  }

  const handleOtpKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`)
      prevInput?.focus()
    }
  }

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const pastedData = e.clipboardData
      .getData('text')
      .slice(0, 6)
      .replace(/[^0-9]/g, '')
    if (pastedData) {
      setOtp(pastedData.padEnd(6, ''))
      const lastIdx = Math.min(pastedData.length - 1, 5)
      document.getElementById(`otp-${lastIdx}`)?.focus()
    }
  }

  const toggleSecondaryExam = (exam: string) => {
    setFormData((prev) => ({
      ...prev,
      secondary_exams: prev.secondary_exams.includes(exam)
        ? prev.secondary_exams.filter((e) => e !== exam)
        : [...prev.secondary_exams, exam],
    }))
  }

  const handleOnboardingSubmit = async () => {
    setLoading(true)
    const finalCoaching =
      formData.coaching === 'Other' ? formData.coaching_other : formData.coaching
    const finalExams = [...formData.secondary_exams]
    if (formData.secondary_other) finalExams.push(formData.secondary_other)

    try {
      const res = await fetch(isEditingProfile ? '/api/v1/user/update' : '/api/v1/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username || undefined,
          profile: {
            display_name: displayName,
            phone: formData.phone ? `${formData.country_code}${formData.phone}` : undefined,
            dob: formData.dob || undefined,
            country: formData.country || undefined,
            state: formData.state || undefined,
            city: formData.city || undefined,
          },
          academic: {
            status: formData.academic_status || undefined,
            target_year: formData.target_year,
            stream: formData.stream || undefined,
            prep_mode: formData.prep_mode || undefined,
            coaching: finalCoaching || undefined,
            batch_schedule: formData.batch_schedule || undefined,
            secondary_exams: finalExams.length > 0 ? finalExams : undefined,
          },
          onboarding: isEditingProfile
            ? undefined
            : {
                found_via: formData.found_via || undefined,
                primary_goal: formData.primary_goal || undefined,
              },
        }),
      })
      const data = await res.json()
      if (data.success) {
        if (isEditingProfile) {
          setIsEditingProfile(false)
          setOnboarding(false)
          // Refresh user data
          const userRes = await fetch('/api/v1/me')
          const userData = await userRes.json()
          if (userData.logged_in) setUser(userData)
        } else if (returnTo) {
          window.location.href = `/api/v1/authorize${returnTo}`
        } else {
          setSuccess(true)
          setOnboarding(false)
        }
      } else {
        setError(data.error || 'Failed to save onboarding')
      }
    } catch {
      setError('Failed to save onboarding')
    } finally {
      setLoading(false)
    }
  }

  const ProfileView = () => {
    const startEditing = () => {
      setStep(1)
      setIsEditingProfile(true)
      setOnboarding(true)
    }

    const DetailRow = ({
      label,
      value,
      onEnterNow,
    }: {
      label: string
      value?: any
      onEnterNow?: () => void
    }) => (
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '12px 0',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <span
          style={{
            fontSize: '12px',
            fontWeight: '600',
            color: 'var(--secondary-text)',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </span>
        {value ? (
          <span style={{ fontSize: '14px', color: 'var(--text-h)' }}>{value}</span>
        ) : (
          <span className="back-link" style={{ fontSize: '12px' }} onClick={onEnterNow}>
            Enter now
          </span>
        )}
      </div>
    )

    return (
      <div className="animate-in">
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'var(--accent)',
              margin: '0 auto 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px',
              color: '#000',
              fontWeight: '700',
            }}
          >
            {displayName[0]?.toUpperCase() || email[0]?.toUpperCase()}
          </div>
          <h2 className="card-title">{displayName}</h2>
          <p className="card-subtitle">@{user?.username}</p>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <DetailRow label="Email" value={user?.email} />
          <DetailRow label="Username" value={`@${user?.username}`} />
          <DetailRow
            label="Phone"
            value={formData.phone ? `${formData.country_code} ${formData.phone}` : undefined}
            onEnterNow={startEditing}
          />
          <DetailRow label="Birthday" value={formData.dob} onEnterNow={startEditing} />
          <DetailRow
            label="Location"
            value={
              formData.city ? `${formData.city}, ${formData.state}, ${formData.country}` : undefined
            }
            onEnterNow={startEditing}
          />
          <DetailRow label="Academic" value={formData.academic_status} onEnterNow={startEditing} />
          <DetailRow
            label="Coaching"
            value={formData.coaching === 'Other' ? formData.coaching_other : formData.coaching}
            onEnterNow={startEditing}
          />
        </div>

        <button className="secondary" onClick={startEditing}>
          Edit Profile Details
        </button>

        <div style={{ marginTop: '16px' }}>
          <button className="secondary" onClick={() => registerPasskey()} disabled={loading}>
            {loading ? 'Processing...' : 'Register Passkey'}
          </button>
        </div>

        <div style={{ marginTop: '16px' }}>
          <button className="danger" onClick={() => (window.location.href = '/api/v1/logout')}>
            Logout from AlphaJEE
          </button>
        </div>
      </div>
    )
  }

  if (success && authStep !== 'profile') {
    return (
      <div className="container">
        <div className="auth-card">
          <div className="logo-section">
            <img src={ALPHAJEE_LOGO} alt="AlphaJEE" className="logo" />
            <h1 className="card-title">Welcome to AlphaJEE!</h1>
            <p className="card-subtitle">Your account is ready.</p>
          </div>
          {!returnTo && (
            <button className="mt-1" onClick={() => (window.location.href = '/')}>
              Go to Dashboard
            </button>
          )}
        </div>
      </div>
    )
  }

  if (onboarding) {
    return (
      <div className="container">
        <div className="auth-card onboarding">
          {user && (
            <div className="user-indicator">
              Onboarding: <strong>{user.profile.display_name || user.email}</strong>
            </div>
          )}
          <div className="progress-bar">
            <div className="progress" style={{ width: `${(step / 9) * 100}%` }}></div>
          </div>

          {step === 1 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                if (formData.phone.length === 0 || formData.phone.length === 10) setStep(2)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Phone Number
              </h2>
              <div className="form-group">
                <label>Contact Number</label>
                <div className="phone-input-group">
                  <select
                    className="country-code-dropdown"
                    value={formData.country_code}
                    onChange={(e) => setFormData({ ...formData, country_code: e.target.value })}
                  >
                    <option value="+91">+91 (IN)</option>
                    <option value="+1">+1 (US)</option>
                    <option value="+44">+44 (UK)</option>
                    <option value="+61">+61 (AU)</option>
                    <option value="+971">+971 (UAE)</option>
                    <option value="+1">+1 (CA)</option>
                    <option value="+65">+65 (SG)</option>
                  </select>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        phone: e.target.value.replace(/[^0-9]/g, '').slice(0, 10),
                      })
                    }
                    placeholder="Enter 10 digit number"
                    required
                  />
                </div>
                <p
                  className="subtitle"
                  style={{ fontSize: '12px', marginTop: '4px', marginBottom: 0, textAlign: 'left' }}
                >
                  no spam. we never sell your phone number, never. pinky promise!!!
                </p>
              </div>
              <div className="button-group">
                <button
                  type="submit"
                  disabled={formData.phone.length !== 10 && formData.phone.length !== 0}
                >
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                if (formData.username && formData.dob && usernameAvailable !== false) setStep(3)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Basic Details
              </h2>
              <div className="form-group">
                <label>Unique Username (@username)</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                    })
                  }
                  required
                  disabled={isEditingProfile}
                />
                {usernameAvailable === true && !isEditingProfile && (
                  <p className="success-msg">Username available!</p>
                )}
                {usernameAvailable === false && !isEditingProfile && (
                  <p className="error">Username already taken</p>
                )}
              </div>
              <div className="form-group">
                <label>Date of Birth</label>
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                  required
                />
              </div>
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(1)}>
                  Back
                </button>
                <button
                  type="submit"
                  disabled={!formData.username || !formData.dob || usernameAvailable === false}
                >
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                if (formData.country && formData.state && formData.city) setStep(4)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Location
              </h2>
              <div className="form-group">
                <label>Country</label>
                <select
                  value={formData.country}
                  onChange={(e) =>
                    setFormData({ ...formData, country: e.target.value, state: '', city: '' })
                  }
                >
                  <option value="">Select Country...</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>State / Region</label>
                <select
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value, city: '' })}
                  disabled={!formData.country || states.length === 0}
                >
                  <option value="">
                    {formData.country
                      ? states.length > 0
                        ? 'Select State...'
                        : 'Loading states...'
                      : 'Select Country first'}
                  </option>
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>City</label>
                <select
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  disabled={!formData.state || cities.length === 0}
                >
                  <option value="">
                    {formData.state
                      ? cities.length > 0
                        ? 'Select City...'
                        : 'Loading cities...'
                      : 'Select State first'}
                  </option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(2)}>
                  Back
                </button>
                <button
                  type="submit"
                  disabled={!formData.country || !formData.state || !formData.city}
                >
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 4 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                setStep(5)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Academic Status
              </h2>
              <div className="options-grid">
                {['Class 11th', 'Class 12th', 'Dropper / Repeater', 'Pre-11th'].map((s) => (
                  <div
                    key={s}
                    className={`option-card ${formData.academic_status === s ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, academic_status: s })}
                  >
                    {s}
                  </div>
                ))}
              </div>
              <div className="form-group" style={{ marginTop: '24px' }}>
                <label>Target JEE Year</label>
                <select
                  value={formData.target_year}
                  onChange={(e) =>
                    setFormData({ ...formData, target_year: parseInt(e.target.value) })
                  }
                >
                  {[2026, 2027, 2028, 2029].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(3)}>
                  Back
                </button>
                <button type="button" className="secondary" onClick={() => setStep(5)}>
                  Skip
                </button>
                <button type="submit" disabled={!formData.academic_status}>
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 5 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                if (formData.stream) setStep(6)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Examination Stream
              </h2>
              <div className="options-grid">
                {['JEE Main Only', 'JEE Main + Advanced', 'Olympiads / KVPY'].map((s) => (
                  <div
                    key={s}
                    className={`option-card ${formData.stream === s ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, stream: s })}
                  >
                    {s}
                  </div>
                ))}
              </div>
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(4)}>
                  Back
                </button>
                <button type="button" className="secondary" onClick={() => setStep(6)}>
                  Skip
                </button>
                <button type="submit" disabled={!formData.stream}>
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 6 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                if (
                  formData.prep_mode &&
                  (formData.prep_mode === 'Self-Study' ||
                    (formData.coaching &&
                      (formData.coaching !== 'Other' || formData.coaching_other)))
                )
                  setStep(7)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Preparation Ecosystem
              </h2>
              <label>Mode of Preparation</label>
              <div className="options-grid small" style={{ marginTop: '8px' }}>
                {['Self-Study', 'Online Coaching', 'Offline Coaching'].map((s) => (
                  <div
                    key={s}
                    className={`option-card ${formData.prep_mode === s ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, prep_mode: s })}
                  >
                    {s}
                  </div>
                ))}
              </div>

              {formData.prep_mode && formData.prep_mode !== 'Self-Study' && (
                <div style={{ marginTop: '24px' }}>
                  <label>Coaching Institute</label>
                  <div className="options-grid small" style={{ marginTop: '8px' }}>
                    {COACHING_OPTIONS.map((c) => (
                      <div
                        key={c}
                        className={`option-card tiny ${formData.coaching === c ? 'selected' : ''}`}
                        onClick={() => setFormData({ ...formData, coaching: c })}
                      >
                        {c}
                      </div>
                    ))}
                  </div>
                  {formData.coaching === 'Other' && (
                    <input
                      style={{ marginTop: '16px' }}
                      type="text"
                      placeholder="Enter your institute name"
                      value={formData.coaching_other}
                      onChange={(e) => setFormData({ ...formData, coaching_other: e.target.value })}
                    />
                  )}
                  <div className="form-group" style={{ marginTop: '24px' }}>
                    <label>Batch Schedule</label>
                    <select
                      value={formData.batch_schedule}
                      onChange={(e) => setFormData({ ...formData, batch_schedule: e.target.value })}
                    >
                      <option value="">Select...</option>
                      <option value="Morning">Morning Batch</option>
                      <option value="Evening">Evening Batch</option>
                      <option value="Integrated">Regular School Integrated</option>
                    </select>
                  </div>
                </div>
              )}
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(5)}>
                  Back
                </button>
                <button type="button" className="secondary" onClick={() => setStep(7)}>
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={
                    !formData.prep_mode ||
                    (formData.prep_mode !== 'Self-Study' &&
                      (!formData.coaching ||
                        (formData.coaching === 'Other' && !formData.coaching_other)))
                  }
                >
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 7 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                setStep(8)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Secondary Target Exams
              </h2>
              <p
                className="card-subtitle"
                style={{ textAlign: 'left', marginBottom: '16px', fontSize: '14px' }}
              >
                Select all that apply
              </p>
              <div className="options-grid small">
                {EXAM_OPTIONS.map((e) => (
                  <div
                    key={e}
                    className={`option-card tiny ${formData.secondary_exams.includes(e) ? 'selected' : ''}`}
                    onClick={() => toggleSecondaryExam(e)}
                  >
                    {e}
                  </div>
                ))}
              </div>
              {formData.secondary_exams.includes('Other') && (
                <input
                  style={{ marginTop: '16px' }}
                  type="text"
                  placeholder="Enter other exams"
                  value={formData.secondary_other}
                  onChange={(e) => setFormData({ ...formData, secondary_other: e.target.value })}
                />
              )}
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(6)}>
                  Back
                </button>
                <button type="button" className="secondary" onClick={() => setStep(8)}>
                  Skip
                </button>
                <button type="submit">Next</button>
              </div>
            </form>
          )}

          {step === 8 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                if (formData.found_via) setStep(9)
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Growth & Attribution
              </h2>
              <label>How did you hear about us?</label>
              <div className="options-grid small" style={{ marginTop: '8px' }}>
                {[
                  'Reddit',
                  'Telegram',
                  'Friend',
                  'YouTube',
                  'Google',
                  'Social Media',
                  'Teacher',
                ].map((s) => (
                  <div
                    key={s}
                    className={`option-card ${formData.found_via === s ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, found_via: s })}
                  >
                    {s}
                  </div>
                ))}
              </div>
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(7)}>
                  Back
                </button>
                <button type="button" className="secondary" onClick={() => setStep(9)}>
                  Skip
                </button>
                <button type="submit" disabled={!formData.found_via}>
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 9 && (
            <form
              className="step animate-in"
              onSubmit={(e) => {
                e.preventDefault()
                if (formData.primary_goal || loading) handleOnboardingSubmit()
              }}
            >
              <h2
                className="card-title"
                style={{ fontSize: '24px', textAlign: 'left', marginBottom: '16px' }}
              >
                Primary Goal
              </h2>
              <div className="options-vertical">
                {[
                  'Solving mock tests',
                  'Tracking metrics',
                  'Revision resources',
                  'Leaderboards',
                  'Exploring',
                ].map((s) => (
                  <div
                    key={s}
                    className={`option-card wide ${formData.primary_goal === s ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, primary_goal: s })}
                  >
                    {s}
                  </div>
                ))}
              </div>
              <div className="button-group">
                <button type="button" className="secondary" onClick={() => setStep(8)}>
                  Back
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={loading}
                  onClick={handleOnboardingSubmit}
                >
                  Skip & Finish
                </button>
                <button type="submit" disabled={!formData.primary_goal || loading}>
                  {loading ? 'Finalizing...' : 'Complete Setup'}
                </button>
              </div>
            </form>
          )}

          {step > 3 && (
            <span className="skip-all-link" onClick={handleOnboardingSubmit}>
              Skip all and finish
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="auth-card">
        <div className="logo-section">
          <img src={ALPHAJEE_LOGO} alt="AlphaJEE" className="logo" />
          {authStep !== 'profile' && <h1 className="card-title">Login to AlphaJEE</h1>}
        </div>

        {authStep === 'profile' ? (
          <ProfileView />
        ) : authStep === 'email' ? (
          <>
            <button
              className="google-btn"
              onClick={() => (window.location.href = '/api/v1/login/google')}
            >
              <img src="https://authjs.dev/img/providers/google.svg" alt="Google" /> Sign in with
              Google
            </button>
            <button
              className="google-btn"
              style={{ marginTop: '12px' }}
              onClick={() => (window.location.href = '/api/v1/login/microsoft')}
            >
              <img src="https://www.svgrepo.com/show/452062/microsoft.svg" alt="Microsoft" /> Sign
              in with Microsoft
            </button>
            <div className="divider">
              <span>OR</span>
            </div>
            <form onSubmit={handleEmailNext}>
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={email}
                  autoComplete="username webauthn"
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div
                id="turnstile-container"
                style={{
                  marginBottom: '16px',
                  display: 'flex',
                  justifyContent: 'center',
                  minHeight: '65px',
                  width: '100%',
                }}
              ></div>
              <button type="submit" disabled={loading || !isValidEmail(email) || !turnstileToken}>
                {' '}
                {loading ? 'Checking...' : 'Continue'}{' '}
              </button>
            </form>
          </>
        ) : authStep === 'otp' ? (
          <form onSubmit={handleVerifyOTP}>
            <div className="form-group">
              <label>Email</label>
              <div className="email-static">
                {email}{' '}
                <span className="back-link" onClick={() => setAuthStep('email')}>
                  Change
                </span>
              </div>
            </div>
            <div className="form-group animate-in">
              <label>Verification Code</label>
              <div className="otp-container">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <input
                    key={idx}
                    id={`otp-${idx}`}
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    className="otp-box"
                    maxLength={idx === 0 ? 6 : 1}
                    value={otp[idx] || ''}
                    onChange={(e) => handleOtpChange(e.target.value, idx)}
                    onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                    onPaste={idx === 0 ? handleOtpPaste : undefined}
                    autoComplete="one-time-code"
                    required
                  />
                ))}
              </div>
              <p
                className="subtitle"
                style={{ fontSize: '12px', marginTop: '12px', marginBottom: 0, textAlign: 'left' }}
              >
                Enter the 6-digit code sent to your email.
              </p>
            </div>
            <button type="submit" disabled={loading || otp.replace(/\s/g, '').length !== 6}>
              {loading ? 'Verifying...' : 'Continue'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAuthSubmit}>
            <div className="form-group">
              <label>Email</label>
              <div className="email-static">
                {email}{' '}
                <span className="back-link" onClick={() => setAuthStep('email')}>
                  Change
                </span>
              </div>
            </div>
            {authStep === 'register' && (
              <div className="form-group animate-in">
                <label>Full Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
            )}
            {authStep === 'forgot_password' && !otpVerified && (
              <div className="form-group animate-in">
                <label>Verification Code</label>
                <div className="otp-container">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <input
                      key={idx}
                      id={`otp-${idx}`}
                      name="otp"
                      type="text"
                      inputMode="numeric"
                      className="otp-box"
                      maxLength={idx === 0 ? 6 : 1}
                      value={otp[idx] || ''}
                      onChange={(e) => handleOtpChange(e.target.value, idx)}
                      onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                      onPaste={idx === 0 ? handleOtpPaste : undefined}
                      autoComplete="one-time-code"
                      required
                    />
                  ))}
                </div>
                <p
                  className="subtitle"
                  style={{
                    fontSize: '12px',
                    marginTop: '12px',
                    marginBottom: 0,
                    textAlign: 'left',
                  }}
                >
                  Enter the 6-digit code sent to your email.
                </p>
              </div>
            )}

            {(authStep !== 'forgot_password' || otpVerified) && (
              <div className="form-group animate-in">
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <label>
                    {authStep === 'password'
                      ? 'Password'
                      : authStep === 'forgot_password'
                        ? 'New Password'
                        : 'Create Password'}
                  </label>
                  {authStep === 'password' && (
                    <span
                      className="back-link"
                      style={{ fontSize: '12px' }}
                      onClick={handleForgotPasswordRequest}
                    >
                      Forgot password?
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={password}
                  autoComplete="password"
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            )}

            {(authStep === 'register' || authStep === 'forgot_password') &&
              (authStep !== 'forgot_password' || otpVerified) && (
                <>
                  <div className="form-group animate-in">
                    <label>
                      {authStep === 'forgot_password' ? 'Confirm New Password' : 'Confirm Password'}
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                  {authStep === 'register' && (
                    <div
                      className="checkbox-group animate-in"
                      onClick={() => setTermsAccepted(!termsAccepted)}
                    >
                      <input type="checkbox" checked={termsAccepted} onChange={() => {}} />
                      <span className="checkbox-label">
                        I accept the Terms of Services and Privacy Policy of AlphaJEE
                      </span>
                    </div>
                  )}
                </>
              )}

            <button type="submit" disabled={loading || (authStep === 'register' && !termsAccepted)}>
              {loading
                ? 'Processing...'
                : authStep === 'password'
                  ? 'Sign In to AlphaJEE'
                  : authStep === 'forgot_password'
                    ? otpVerified
                      ? isInitialSetup
                        ? 'Set Up Password'
                        : 'Reset Password'
                      : 'Verify Code'
                    : 'Continue'}
            </button>
            {authStep === 'forgot_password' && (
              <button
                type="button"
                className="secondary mt-1"
                onClick={() => setAuthStep('password')}
              >
                Back to Login
              </button>
            )}
          </form>
        )}
        {error && <p className="error">{error}</p>}
      </div>

      <div className="footer-info">
        <span>Meritverse Private Limited</span>
      </div>

      <div className="footer-links">
        <span className="footer-link">Privacy Policy</span>
        <span className="footer-link">Terms of Service</span>
        <span className="footer-link">Support</span>
      </div>
    </div>
  )
}

export default App
