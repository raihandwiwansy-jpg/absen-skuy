'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { getJakartaDateString } from '@/lib/date'

interface RekapRecord {
  id: string
  memberId: string
  memberName: string
  instrument: string
  rawDate: string
  formattedDate: string
  time: string
  createdAt: string
}

interface RekapData {
  totalMembers: number
  totalPresent: number
  totalRecords: number
  records: RekapRecord[]
}

const INSTRUMENTS = [
  'Semua Seksi',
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

function getPeriodRange(mode: 'week' | 'month', anchorDate: string) {
  const anchor = new Date(`${anchorDate}T00:00:00.000Z`)
  let start: Date
  let end: Date
  if (mode === 'week') {
    const daysSinceMonday = (anchor.getUTCDay() + 6) % 7
    start = new Date(anchor)
    start.setUTCDate(anchor.getUTCDate() - daysSinceMonday)
    end = new Date(start)
    end.setUTCDate(start.getUTCDate() + 6)
  } else {
    start = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1))
    end = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0))
  }

  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  }
}

export default function AdminRekapPage() {
  const todayStr = getJakartaDateString()
  const [filterMode, setFilterMode] = useState<'day' | 'week' | 'month' | 'custom' | 'all'>('day')
  const [selectedDate, setSelectedDate] = useState<string>(todayStr)
  const [startDate, setStartDate] = useState<string>(todayStr)
  const [endDate, setEndDate] = useState<string>(todayStr)
  const [selectedInstrument, setSelectedInstrument] = useState<string>('Semua Seksi')
  const [error, setError] = useState<string>('')

  const [rekap, setRekap] = useState<RekapData>({
    totalMembers: 0,
    totalPresent: 0,
    totalRecords: 0,
    records: [],
  })
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    const controller = new AbortController()
    const loadRekap = async () => {
      setLoading(true)
      setError('')
      if (filterMode === 'custom' && (!startDate || !endDate || startDate > endDate)) {
        setError('Pilih rentang tanggal yang valid.')
        setLoading(false)
        return
      }

      try {
        const params = new URLSearchParams()
        if (filterMode === 'day') {
          params.set('date', selectedDate)
        } else if (filterMode === 'week' || filterMode === 'month') {
          const range = getPeriodRange(filterMode, selectedDate)
          params.set('startDate', range.startDate)
          params.set('endDate', range.endDate)
        } else if (filterMode === 'custom') {
          params.set('startDate', startDate)
          params.set('endDate', endDate)
        } else {
          params.set('date', 'all')
        }

        if (selectedInstrument !== 'Semua Seksi') {
          params.set('instrument', selectedInstrument)
        }

        const response = await fetch(`/api/attendance/rekap?${params}`, {
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.error || 'Gagal memuat rekap kehadiran.')
        }
        setRekap(data)
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === 'AbortError') return
        setError(loadError instanceof Error ? loadError.message : 'Gagal memuat rekap kehadiran.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadRekap()
    return () => controller.abort()
  }, [filterMode, selectedDate, startDate, endDate, selectedInstrument])

  const periodRange = filterMode === 'week' || filterMode === 'month'
    ? getPeriodRange(filterMode, selectedDate)
    : null
  const periodLabel = filterMode === 'day'
    ? `Tanggal ${selectedDate}`
    : filterMode === 'week'
      ? `Minggu ${periodRange?.startDate} sampai ${periodRange?.endDate}`
      : filterMode === 'month'
        ? new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' })
            .format(new Date(`${selectedDate}T00:00:00.000Z`))
        : filterMode === 'custom'
          ? `${startDate} sampai ${endDate}`
          : 'Semua riwayat'

  const percentage = rekap.totalMembers > 0
    ? Math.round((rekap.totalPresent / rekap.totalMembers) * 100)
    : 0

  return (
    <div id="attendance-report" className="flex-1 flex flex-col p-4 md:p-6 space-y-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <header className="flex justify-between items-center pb-4 border-b border-[#D4AF37]/20">
        <div>
          <Link href="/admin/dashboard" className="screen-only text-xs text-[#D4AF37] hover:underline mb-1 inline-block">
            ← Kembali ke Dashboard
          </Link>
          <h1 className="text-xl md:text-2xl font-bold gold-gradient-text">
            Rekap Kehadiran Anggota
          </h1>
          <p className="print-only hidden text-sm text-gray-700">Periode: {periodLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={loading || Boolean(error) || rekap.records.length === 0}
          className="screen-only px-4 py-2 gold-button rounded-lg text-xs font-bold disabled:opacity-50"
        >
          Cetak / Simpan PDF
        </button>
      </header>

      {/* Summary Card Indikator */}
      <div className="gold-card p-5 space-y-3">
        <div className="flex justify-between items-center">
          <div>
            <span className="text-xs uppercase font-semibold text-[#D4AF37] tracking-wider block">
              Ringkasan Kehadiran
            </span>
            <p className="text-2xl font-extrabold text-white mt-1">
              <span className="text-[#D4AF37]">{rekap.totalPresent}</span> dari{' '}
              <span className="text-gray-300">{rekap.totalMembers}</span> Anggota Hadir
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-extrabold gold-gradient-text">{percentage}%</span>
            <span className="block text-[10px] text-gray-400">Persentase</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-900 rounded-full h-3 overflow-hidden border border-[#D4AF37]/20">
          <div
            className="bg-gradient-to-r from-[#B8960C] to-[#D4AF37] h-full transition-all duration-500 rounded-full"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Filter Controls */}
      <div className="gold-card p-4 space-y-4 screen-only">
        <h2 className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
          Filter & Periode
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 screen-only">
          {/* Dropdown Mode Filter */}
          <div>
            <label className="block text-xs text-gray-300 mb-1">Periode Waktu</label>
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as typeof filterMode)}
              className="w-full px-3 py-2 gold-input text-xs bg-[#1E1E1E]"
            >
              <option value="day">Per Hari</option>
              <option value="week">Per Minggu</option>
              <option value="month">Per Bulan</option>
              <option value="custom">Rentang Tanggal Custom</option>
              <option value="all">Semua Riwayat (Tanpa Filter)</option>
            </select>
          </div>

          {/* Filter Seksi / Instrumen */}
          <div>
            <label className="block text-xs text-gray-300 mb-1">Seksi / Instrumen</label>
            <select
              value={selectedInstrument}
              onChange={(e) => setSelectedInstrument(e.target.value)}
              className="w-full px-3 py-2 gold-input text-xs bg-[#1E1E1E]"
            >
              {INSTRUMENTS.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(filterMode === 'day' || filterMode === 'week' || filterMode === 'month') && (
          <div className="screen-only">
            <label htmlFor="period-date" className="block text-[11px] text-gray-400 mb-1">
              {filterMode === 'day' ? 'Pilih tanggal' : filterMode === 'week' ? 'Pilih tanggal dalam minggu' : 'Pilih bulan'}
            </label>
            <input
              id="period-date"
              type={filterMode === 'month' ? 'month' : 'date'}
              value={filterMode === 'month' ? selectedDate.slice(0, 7) : selectedDate}
              onChange={(event) => {
                const value = event.target.value
                if (!value) return
                setSelectedDate(filterMode === 'month' ? `${value}-01` : value)
              }}
              max={filterMode === 'month' ? undefined : todayStr}
              className="w-full px-3 py-1.5 gold-input text-xs"
            />
            {filterMode === 'day' && (
              <p className="mt-1 text-[10px] text-gray-500">Hari ini: {todayStr}</p>
            )}
          </div>
        )}

        {filterMode === 'custom' && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-800">
            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Tanggal Mulai</label>
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-1.5 gold-input text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Tanggal Akhir</label>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-1.5 gold-input text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* Content Section */}
      {error && (
        <div role="alert" className="rounded-lg border border-red-500/50 bg-red-950/70 p-3 text-sm text-red-200">
          {error}
        </div>
      )}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-[#D4AF37] animate-pulse text-sm">Memuat data rekap...</p>
        </div>
      ) : rekap.records.length === 0 ? (
        <div className="gold-card p-8 text-center space-y-2">
          <span className="text-3xl">📋</span>
          <p className="text-sm font-bold text-gray-300">Belum ada data kehadiran</p>
          <p className="text-xs text-gray-500">
            Tidak ditemukan catatan absensi untuk kriteria filter ini.
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE VIEW (Card List Layout) */}
          <div className="screen-only block md:hidden space-y-3">
            <div className="flex justify-between items-center px-1">
              <span className="text-xs font-bold text-[#D4AF37]">
                Daftar Absen ({rekap.records.length} Catatan)
              </span>
            </div>
            {rekap.records.map((r, idx) => (
              <div key={r.id} className="gold-card p-4 space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-mono text-[#D4AF37] font-bold">#{idx + 1}</span>
                      <h3 className="font-bold text-white text-sm">{r.memberName}</h3>
                    </div>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-[10px] rounded-full">
                      {r.instrument}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-emerald-950 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold rounded-lg block">
                      Hadir
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-800 text-xs text-gray-400">
                  <span>📅 {r.formattedDate}</span>
                  <span className="font-mono text-[#D4AF37]">⏰ {r.time}</span>
                </div>
              </div>
            ))}
          </div>

          {/* DESKTOP VIEW (Table Layout) */}
          <div className="desktop-report-table hidden md:block gold-card overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1E1E1E] text-[#D4AF37] border-b border-[#D4AF37]/30 uppercase text-[11px] font-bold">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4">Nama Anggota</th>
                  <th className="py-3 px-4">Seksi / Instrumen</th>
                  <th className="py-3 px-4">Tanggal Absen</th>
                  <th className="py-3 px-4">Jam Absen (WIB)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {rekap.records.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-[#1A1A1A] transition">
                    <td className="py-3.5 px-4 font-mono text-center text-gray-500">{idx + 1}</td>
                    <td className="py-3.5 px-4 font-bold text-white">{r.memberName}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-[11px] rounded-full">
                        {r.instrument}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-300">{r.formattedDate}</td>
                    <td className="py-3.5 px-4 font-mono text-[#D4AF37] font-bold">{r.time}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-1 bg-emerald-950 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold rounded-lg inline-block">
                        ✓ Hadir
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
