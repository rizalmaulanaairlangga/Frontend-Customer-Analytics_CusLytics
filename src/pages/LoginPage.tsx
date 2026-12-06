import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BarChart3, FlaskConical, Info, Layers3 } from 'lucide-react'
import { useGuestAuth } from '../contexts/GuestAuthContext'

const clusterDots = [
  { className: 'is-teal', left: '10%', top: '62%' },
  { className: 'is-teal', left: '18%', top: '76%' },
  { className: 'is-teal', left: '25%', top: '54%' },
  { className: 'is-teal', left: '31%', top: '69%' },
  { className: 'is-teal', left: '15%', top: '45%' },
  { className: 'is-amber', left: '45%', top: '42%' },
  { className: 'is-amber', left: '53%', top: '55%' },
  { className: 'is-amber', left: '59%', top: '35%' },
  { className: 'is-amber', left: '49%', top: '66%' },
  { className: 'is-coral', left: '73%', top: '24%' },
  { className: 'is-coral', left: '81%', top: '38%' },
  { className: 'is-coral', left: '87%', top: '18%' },
  { className: 'is-coral', left: '77%', top: '50%' },
  { className: 'is-coral', left: '91%', top: '45%' },
] as const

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
      <section className="login-brand">
        <div className="login-brand__inner">
          <img className="login-brand__logo" src="/cuslytics-logo-horizontal.svg" alt="CusLytics" />
          <h1 className="login-brand__headline">
            Understand Your Customers.
            <span>Make Smarter Decisions.</span>
          </h1>
          <p className="login-brand__copy">
            CusLytics membantu tim memahami perilaku pelanggan lewat analisis RFM dan machine learning,
            dari kualitas data transaksi hingga segmentasi pelanggan dan rekomendasi tindakan.
          </p>
          <div className="login-visual" aria-hidden="true">
            <div className="login-visual__card">
              <div className="login-visual__head">
                <span>Segmentasi pelanggan</span>
                <span className="login-visual__legend">RFM</span>
              </div>
              <div className="login-cluster">
                {clusterDots.map((dot, index) => (
                  <span
                    key={index}
                    className={`login-cluster__dot ${dot.className}`}
                    style={{ left: dot.left, top: dot.top }}
                  />
                ))}
              </div>
              <div className="login-cluster__labels">
                <span className="is-teal">Champions</span>
                <span className="is-amber">Loyal</span>
                <span className="is-coral">At Risk</span>
              </div>
            </div>
            <div className="login-visual__row">
              <div className="login-visual__card">
                <div className="login-visual__head">
                  <span>Tren penjualan</span>
                </div>
                <svg className="login-sparkline" viewBox="0 0 120 40" fill="none" aria-hidden="true">
                  <polyline points="2,32 22,26 40,29 58,20 76,23 94,13 118,6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="login-visual__card">
                <div className="login-visual__head">
                  <span>Profil RFM</span>
                </div>
                <div className="login-rfm">
                  <div className="login-rfm__row">
                    <span>R</span>
                    <div className="login-rfm__track"><span style={{ width: '76%' }} /></div>
                  </div>
                  <div className="login-rfm__row">
                    <span>F</span>
                    <div className="login-rfm__track"><span style={{ width: '54%' }} /></div>
                  </div>
                  <div className="login-rfm__row">
                    <span>M</span>
                    <div className="login-rfm__track"><span style={{ width: '66%' }} /></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <ul className="login-brand__points">
            <li><Layers3 size={16} aria-hidden="true" />Segmentasi RFM</li>
            <li><FlaskConical size={16} aria-hidden="true" />Clustering K-Means</li>
            <li><BarChart3 size={16} aria-hidden="true" />Intelligence penjualan</li>
          </ul>
        </div>
      </section>
      <section className="login-entry">
        <div className="login-card">
          <h2>Selamat Datang di CusLytics</h2>
          <p className="login-copy">
            Coba dashboard Customer &amp; Sales Intelligence tanpa registrasi. Masuk sebagai tamu dan
            langsung jelajahi analisis pelanggan, penjualan, dan machine learning.
          </p>
          <div className="login-warning" role="note">
            <span className="login-warning__icon" aria-hidden="true"><Info size={17} /></span>
            <div>
              <strong>Akses demo tamu</strong>
              <p>Seluruh data percobaan dan data akun tamu akan dihapus otomatis setelah 12 jam sejak dibuat, atau saat Anda keluar/logout dari browser ini.</p>
            </div>
          </div>
          {error ? <p className="login-error" role="alert">{error}</p> : null}
          <button className="login-submit" type="button" onClick={onGuestLogin} disabled={loading} aria-busy={loading}>
            {loading ? 'Menyiapkan sesi...' : 'Mulai Jelajahi Dashboard'}
          </button>
          <p className="login-meta">Tanpa registrasi. Sesi tamu terisolasi dan berlaku 12 jam.</p>
        </div>
      </section>
    </main>
  )
}
