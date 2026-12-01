'use client'

import { useState } from 'react'
import { startAuthentication } from '@simplewebauthn/browser'
import Link from 'next/link'

interface SuccessData {
  name: string
  instrument: string
  time: string
}

export default function HomePage() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<SuccessData | null>(null)

  const handleStartAttendance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return

    setError('')
    setSuccess(null)
    setLoading(true)

    try {
      if (!window.isSecureContext && window.location.hostname !== 'localhost') {
        throw new Error('Absensi biometrik memerlukan koneksi HTTPS. Buka situs melalui Safari dengan alamat HTTPS.')
      }

      if (!window.PublicKeyCredential || !navigator.credentials) {
        throw new Error('Perangkat atau browser ini belum mendukung passkey. Coba gunakan Safari versi terbaru.')
      }

      // 1. Validate Daily Code & Get Auth Options
      const optionsRes = await fetch('/api/webauthn/authenticate/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      })

      const optionsData = await optionsRes.json()

      if (!optionsRes.ok) {
        throw new Error(optionsData.error || 'Kode harian tidak valid.')
      }

      // 2. Trigger WebAuthn Biometric Authentication
      let authResp
      try {
        authResp = await startAuthentication({ optionsJSON: optionsData.options })
      } catch (err) {
        if (err instanceof Error && err.name === 'NotAllowedError') {
          throw new Error('Proses absensi biometrik dibatalkan oleh pengguna.')
        }
        throw err
      }

      // 3. Verify Authentication & Record Attendance
      const verifyRes = await fetch('/api/webauthn/authenticate/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dailyCodeId: optionsData.dailyCodeId,
          challengeKey: optionsData.challengeKey,
          response: authResp,
        }),
      })

      const verifyData = await verifyRes.json()

      if (verifyRes.ok && verifyData.verified) {
        setSuccess(verifyData.member)
        setCode('')
      } else {
        throw new Error(verifyData.error || 'Absensi gagal.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan sistem.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col justify-between p-6">
      {/* Header */}
      <div className="flex justify-between items-center pb-4 border-b border-[#D4AF37]/20">
        <div className="flex items-center space-x-2">
          <span className="text-xl">🎺</span>
          <span className="font-bold text-sm gold-gradient-text">Marching Band Pass</span>
        </div>
        <Link
          href="/admin/login"
          className="text-xs text-[#D4AF37] hover:underline bg-[#D4AF37]/10 px-3 py-1 rounded-full border border-[#D4AF37]/30"
        >
          Admin Portal
        </Link>
      </div>

      {/* Main Absensi Card */}
      <div className="my-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-20 h-20 bg-[#D4AF37]/10 border-2 border-[#D4AF37] rounded-full flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(212,175,55,0.3)]">
            <span className="text-4xl">🔐</span>
          </div>
          <h1 className="text-2xl font-extrabold gold-gradient-text">
            Absensi Biometrik
          </h1>
          <p className="text-xs text-gray-400">
            Masukkan kode harian lalu verifikasi dengan Face ID, Touch ID, atau kode sandi perangkat
          </p>
        </div>

        {/* Success Card */}
        {success ? (
          <div className="gold-card p-6 text-center space-y-3 bg-emerald-950/40 border-emerald-500/50 animate-fade-in">
            <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
              ✓
            </div>
            <h2 className="text-lg font-bold text-emerald-300">Absensi Berhasil!</h2>
            <div className="text-sm space-y-1 text-gray-200">
              <p className="font-bold text-white text-base">{success.name}</p>
              <p className="text-xs text-[#D4AF37]">{success.instrument}</p>
              <p className="text-[11px] text-gray-400">Waktu: {success.time} WIB</p>
            </div>
            <button
              onClick={() => setSuccess(null)}
              className="mt-4 w-full py-2 px-4 bg-emerald-900/50 text-emerald-200 rounded-xl text-xs font-bold border border-emerald-500/30"
            >
              Kirim Absen Lagi
            </button>
          </div>
        ) : (
          <div className="gold-card p-6">
            <form onSubmit={handleStartAttendance} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-950/80 border border-red-500/50 rounded-lg text-red-200 text-xs text-center">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#D4AF37] uppercase tracking-wider mb-2">
                  Kode Harian Hari Ini
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Masukkan Kode (cth: MB8492)"
                  className="w-full px-4 py-3.5 gold-input text-center text-lg font-mono font-bold tracking-widest uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !code.trim()}
                className="w-full py-4 px-4 gold-button rounded-xl text-sm font-extrabold flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>{loading ? 'Menunggu verifikasi perangkat...' : '🔐 Verifikasi & Absen'}</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="text-center text-[11px] text-gray-500 pt-4 border-t border-gray-900">
        Aplikasi Absensi Marching Band © {new Date().getFullYear()} • Passkey aman dengan WebAuthn
      </footer>
    </div>
  )
}
