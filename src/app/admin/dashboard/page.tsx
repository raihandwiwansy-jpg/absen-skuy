'use client'

import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function AdminDashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [dailyCode, setDailyCode] = useState<string | null>(null)
  const [todayDate, setTodayDate] = useState<string>('')
  const [codeLoading, setCodeLoading] = useState<boolean>(false)
  const [copied, setCopied] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login')
    }
  }, [status, router])

  const fetchDailyCode = async () => {
    try {
      const res = await fetch('/api/daily-code')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal memuat kode harian.')
      setTodayDate(data.date)
      setDailyCode(data.code)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Gagal memuat kode harian.')
    }
  }

  useEffect(() => {
    if (status === 'authenticated') {
      fetchDailyCode()
    }
  }, [status])

  const handleGenerateCode = async () => {
    setCodeLoading(true)
    setError('')
    try {
      const res = await fetch('/api/daily-code', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal membuat kode harian.')
      setTodayDate(data.date)
      setDailyCode(data.code)
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : 'Gagal membuat kode harian.')
    } finally {
      setCodeLoading(false)
    }
  }

  const copyToClipboard = async () => {
    if (dailyCode) {
      try {
        await navigator.clipboard.writeText(dailyCode)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch {
        setError('Browser tidak mengizinkan penyalinan kode. Salin kode secara manual.')
      }
    }
  }

  if (status === 'loading') {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <p className="text-[#D4AF37] animate-pulse font-medium">Memuat data admin...</p>
      </div>
    )
  }

  if (!session) return null

  return (
    <div className="flex-1 flex flex-col p-6 space-y-6">
      <header className="flex justify-between items-center pb-4 border-b border-[#D4AF37]/20">
        <div>
          <h1 className="text-xl font-bold gold-gradient-text">Dashboard Admin</h1>
          <p className="text-xs text-gray-400">Selamat datang, {session.user?.name}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/admin/login' })}
          className="text-xs text-red-400 hover:text-red-300 border border-red-900/50 bg-red-950/30 px-3 py-1.5 rounded-lg"
        >
          Keluar
        </button>
      </header>

      {error && (
        <div role="alert" className="p-3 bg-red-950/80 border border-red-500/50 rounded-lg text-red-200 text-xs">
          {error}
        </div>
      )}

      {/* Widget Generator Kode Harian */}
      <div className="gold-card p-5 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              Kode Absen Hari Ini (WIB)
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">{todayDate || 'Tanggal'}</p>
          </div>
          <span className="text-2xl">🔑</span>
        </div>

        <div className="bg-[#0A0A0A] border border-[#D4AF37]/30 rounded-xl p-4 text-center">
          {dailyCode ? (
            <div className="space-y-2">
              <span className="text-3xl font-mono font-extrabold text-[#D4AF37] tracking-widest block">
                {dailyCode}
              </span>
              <button
                onClick={copyToClipboard}
                className="text-[11px] text-[#D4AF37] hover:underline inline-block"
              >
                {copied ? '✓ Berhasil Disalin' : '📋 Salin Kode'}
              </button>
            </div>
          ) : (
            <span className="text-xs text-gray-500 block py-2">
              Belum ada kode harian untuk hari ini.
            </span>
          )}
        </div>

        <button
          onClick={handleGenerateCode}
          disabled={codeLoading}
          className="w-full py-2.5 px-4 gold-button rounded-xl text-xs font-bold disabled:opacity-50"
        >
          {codeLoading ? 'Memproses Kode...' : dailyCode ? '↻ Generate Ulang Kode' : '⚡ Buat Kode Harian'}
        </button>
      </div>

      {/* Navigasi Utama */}
      <div className="grid grid-cols-1 gap-4">
        <Link
          href="/admin/rekap"
          className="gold-card p-5 block hover:border-[#D4AF37] transition group bg-gradient-to-r from-[#141414] to-[#1E1B0E]"
        >
          <div className="flex justify-between items-center">
            <div>
              <span className="text-2xl">📊</span>
              <h2 className="text-base font-bold text-white group-hover:text-[#D4AF37] transition mt-2">
                Rekap Kehadiran Anggota
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Lihat daftar hadir per hari, minggu, bulan, atau rentang tanggal dan simpan PDF
              </p>
            </div>
            <span className="text-lg text-[#D4AF37]">→</span>
          </div>
        </Link>

        <Link
          href="/admin/anggota"
          className="gold-card p-5 block hover:border-[#D4AF37] transition group"
        >
          <div className="flex justify-between items-center">
            <div>
              <span className="text-2xl">👥</span>
              <h2 className="text-base font-bold text-white group-hover:text-[#D4AF37] transition mt-2">
                Manajemen & Registrasi Anggota
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Tambah anggota baru & daftarkan passkey (Face ID, Touch ID, atau kunci layar)
              </p>
            </div>
            <span className="text-lg text-[#D4AF37]">→</span>
          </div>
        </Link>

        <Link
          href="/"
          className="gold-card p-5 block hover:border-[#D4AF37] transition group"
        >
          <div className="flex justify-between items-center">
            <div>
              <span className="text-2xl">📱</span>
              <h2 className="text-base font-bold text-white group-hover:text-[#D4AF37] transition mt-2">
                Halaman Absen Publik
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Uji coba alur absensi publik dengan input kode & scan sidik jari
              </p>
            </div>
            <span className="text-lg text-[#D4AF37]">→</span>
          </div>
        </Link>
      </div>
    </div>
  )
}
