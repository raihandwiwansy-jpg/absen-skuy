'use client'

import { useState, useEffect } from 'react'
import { startRegistration } from '@simplewebauthn/browser'
import Link from 'next/link'

interface CredentialInfo {
  id: string
  credentialID: string
  createdAt: string
}

interface Member {
  id: string
  name: string
  instrument: string
  credentials: CredentialInfo[]
}

const INSTRUMENTS = [
  'Trumpet (Brass)',
  'Mellophone (Brass)',
  'Baritone / Euphonium (Brass)',
  'Tuba / Sousaphone (Brass)',
  'Snare Drum (Battery)',
  'Tenor / Multi-Drum (Battery)',
  'Bass Drum (Battery)',
  'Cymbals (Battery)',
  'Front Ensemble / Pit (Marimba/Vibe)',
  'Color Guard (Flag/Rifle/Sabre)',
  'Field Commander / Major',
]

export default function AdminAnggotaPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [name, setName] = useState('')
  const [instrument, setInstrument] = useState(INSTRUMENTS[0])
  const [loading, setLoading] = useState(false)
  const [registeringId, setRegisteringId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null)

  const fetchMembers = async () => {
    try {
      const res = await fetch('/api/members')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar anggota.')
      if (!Array.isArray(data)) throw new Error('Format data anggota tidak valid.')
      setMembers(data)
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : 'Gagal memuat daftar anggota.',
        isError: true,
      })
    }
  }

  useEffect(() => {
    fetchMembers()
  }, [])

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setLoading(true)
    setMessage(null)

    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, instrument }),
      })

      const data = await res.json()

      if (res.ok) {
        setMessage({ text: `Anggota "${data.name}" berhasil ditambahkan!` })
        setName('')
        fetchMembers()
      } else {
        setMessage({ text: data.error || 'Gagal menambah anggota', isError: true })
      }
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        isError: true,
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRegisterBiometric = async (memberId: string, memberName: string) => {
    setRegisteringId(memberId)
    setMessage(null)

    try {
      if (!window.isSecureContext && window.location.hostname !== 'localhost') {
        throw new Error('Pendaftaran passkey memerlukan koneksi HTTPS.')
      }

      if (!window.PublicKeyCredential || !navigator.credentials) {
        throw new Error('Browser ini belum mendukung passkey. Coba gunakan Safari versi terbaru.')
      }

      // 1. Get options from server
      const optRes = await fetch('/api/webauthn/register/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId }),
      })

      const options = await optRes.json()

      if (!optRes.ok) {
        throw new Error(options.error || 'Gagal menyiapkan registrasi biometrik')
      }

      // 2. Trigger WebAuthn browser biometrics
      let attResp
      try {
        attResp = await startRegistration({ optionsJSON: options })
      } catch (registrationError) {
        if (registrationError instanceof Error && registrationError.name === 'NotAllowedError') {
          throw new Error('Proses pendaftaran passkey dibatalkan oleh pengguna.')
        }
        throw registrationError
      }

      // 3. Send response to server for verification
      const verifyRes = await fetch('/api/webauthn/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, response: attResp }),
      })

      const verifyData = await verifyRes.json()

      if (verifyRes.ok && verifyData.verified) {
        setMessage({ text: `Passkey untuk "${memberName}" berhasil terdaftar!` })
        fetchMembers()
      } else {
        throw new Error(verifyData.error || 'Verifikasi sidik jari gagal.')
      }
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : 'Gagal mendaftarkan passkey.',
        isError: true,
      })
    } finally {
      setRegisteringId(null)
    }
  }

  return (
    <div className="flex-1 flex flex-col p-6 space-y-6">
      <header className="flex justify-between items-center pb-4 border-b border-[#D4AF37]/20">
        <div>
          <Link href="/admin/dashboard" className="text-xs text-[#D4AF37] hover:underline mb-1 inline-block">
            ← Kembali ke Dashboard
          </Link>
          <h1 className="text-xl font-bold gold-gradient-text">Kelola & Registrasi Anggota</h1>
        </div>
      </header>

      {message && (
        <div
          className={`p-4 rounded-xl text-sm ${
            message.isError
              ? 'bg-red-950/80 border border-red-500/50 text-red-200'
              : 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Form Tambah Anggota */}
      <div className="gold-card p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#D4AF37] uppercase tracking-wider">
          Tambah Anggota Baru
        </h2>
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-xs text-gray-300 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              placeholder="Contoh: Budi Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 gold-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1">Seksi / Instrumen</label>
            <select
              value={instrument}
              onChange={(e) => setInstrument(e.target.value)}
              className="w-full px-3 py-2.5 gold-input text-sm bg-[#1E1E1E]"
            >
              {INSTRUMENTS.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 gold-button rounded-xl text-sm font-bold disabled:opacity-50"
          >
            {loading ? 'Menyimpan...' : '+ Tambah Anggota'}
          </button>
        </form>
      </div>

      {/* Daftar Anggota */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#D4AF37] uppercase tracking-wider">
          Daftar Anggota ({members.length})
        </h2>

        {members.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-6">Belum ada data anggota.</p>
        ) : (
          members.map((m) => {
            const hasBio = m.credentials && m.credentials.length > 0
            const isReg = registeringId === m.id

            return (
              <div key={m.id} className="gold-card p-4 flex flex-col space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-white text-sm">{m.name}</h3>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-[10px] rounded-full">
                      {m.instrument}
                    </span>
                  </div>
                  <div>
                    {hasBio ? (
                      <span className="px-2 py-1 bg-emerald-950 border border-emerald-500/50 text-emerald-400 text-[10px] font-bold rounded-lg flex items-center space-x-1">
                        <span>✓</span>
                        <span>Passkey Aktif</span>
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-yellow-950/50 border border-yellow-600/30 text-yellow-500 text-[10px] font-bold rounded-lg">
                        Belum Didaftarkan
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleRegisterBiometric(m.id, m.name)}
                  disabled={isReg}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center space-x-2 ${
                    hasBio
                      ? 'bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700'
                      : 'gold-button'
                  } disabled:opacity-50`}
                >
                  <span>🔐</span>
                  <span>
                    {isReg
                      ? 'Menunggu verifikasi perangkat...'
                      : hasBio
                      ? 'Daftarkan Passkey Tambahan'
                      : 'Daftarkan Passkey'}
                  </span>
                </button>
                <p className="text-[11px] text-gray-500">
                  Gunakan Face ID, Touch ID, atau kode sandi perangkat yang mendukung passkey.
                </p>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
