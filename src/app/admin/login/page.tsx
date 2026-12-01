'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function AdminLoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await signIn('credentials', {
        username,
        password,
        redirect: false,
      })

      if (res?.error) {
        setError('Username atau password salah!')
        setLoading(false)
      } else if (res?.ok) {
        router.push('/admin/dashboard')
        router.refresh()
      }
    } catch (err) {
      setError('Terjadi kesalahan sistem.')
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col justify-center px-6 py-12">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-[#D4AF37]/10 border-2 border-[#D4AF37] rounded-full flex items-center justify-center mx-auto mb-4 shadow-[0_0_15px_rgba(212,175,55,0.3)]">
          <span className="text-2xl">🎺</span>
        </div>
        <h1 className="text-3xl font-extrabold gold-gradient-text">Admin Login</h1>
        <p className="text-sm text-gray-400 mt-2">
          Aplikasi Absensi Marching Band
        </p>
      </div>

      <div className="gold-card p-6">
        <form onSubmit={handleLogin} className="space-y-5">
          {error && (
            <div className="p-3 bg-red-950/80 border border-red-500/50 rounded-lg text-red-200 text-sm text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#D4AF37] uppercase tracking-wider mb-2">
              Username Admin
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username"
              className="w-full px-4 py-3 gold-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#D4AF37] uppercase tracking-wider mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 gold-input text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 gold-button rounded-xl text-sm font-bold flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {loading ? (
              <span>Memproses...</span>
            ) : (
              <span>Masuk Dashboard</span>
            )}
          </button>
        </form>
      </div>

      <div className="mt-8 text-center text-xs text-gray-500">
        Akun admin dibuat melalui seeder. Periksa konfigurasi <code className="text-[#D4AF37]">ADMIN_USERNAME</code> dan{' '}
        <code className="text-[#D4AF37]">ADMIN_PASSWORD</code> di environment.
      </div>
    </div>
  )
}
