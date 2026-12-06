import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useGuestAuth } from '../contexts/GuestAuthContext'

export function LoginPage() {
  const { loginAsGuest } = useGuestAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (searchParams.size > 0) {
      navigate('/', { replace: true })
    }
  }, [searchParams, navigate])

  const onGuestLogin = async () => {
    setLoading(true)
    setError('')
    try {
      await loginAsGuest()
    } catch {
      setError('Sesi tamu tidak bisa dibuat saat ini. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <p className="login-eyebrow">CusLytics</p>
        <h1>Masuk sebagai tamu</h1>
        <p className="login-copy">
          Ini adalah akses demo. Anda bisa menjelajahi dashboard dan menjalankan eksperimen tanpa membuat akun.
        </p>
        <div className="login-warning" role="note" aria-label="Peringatan sesi tamu">
          <strong>Penting</strong>
          <p>Seluruh data percobaan dan data akun tamu akan dihapus otomatis setelah 12 jam sejak dibuat, atau saat Anda keluar/logout dari browser ini.</p>
        </div>
        {error ? <p className="login-error" role="alert">{error}</p> : null}
        <button className="btn-primary login-submit" type="button" onClick={onGuestLogin} disabled={loading}>
          {loading ? 'Menyiapkan sesi...' : 'Lanjut sebagai tamu'}
        </button>
      </div>
    </main>
  )
}
