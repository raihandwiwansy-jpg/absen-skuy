import { NextResponse } from 'next/server'
import { generateAuthenticationOptions } from '@simplewebauthn/server'
import { prisma } from '@/lib/prisma'
import { setChallenge } from '@/lib/webauthnStore'

function getTodayString(): string {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function POST(req: Request) {
  try {
    const { code } = await req.json()

    if (!code || !code.trim()) {
      return NextResponse.json(
        { error: 'Kode harian wajib diisi' },
        { status: 400 }
      )
    }

    const todayStr = getTodayString()
    const cleanCode = code.trim().toUpperCase()

    const dailyCode = await prisma.dailyCode.findFirst({
      where: {
        code: cleanCode,
        date: todayStr,
      },
    })

    if (!dailyCode) {
      return NextResponse.json(
        { error: 'Kode harian tidak valid atau tidak cocok untuk hari ini.' },
        { status: 400 }
      )
    }

    const allCredentials = await prisma.credential.findMany()

    if (allCredentials.length === 0) {
      return NextResponse.json(
        { error: 'Belum ada anggota yang terdaftar dengan sidik jari/biometrik.' },
        { status: 400 }
      )
    }

    const host = req.headers.get('host') || 'localhost:3000'
    const rpID = host.split(':')[0]

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: allCredentials.map((cred) => ({
        id: cred.credentialID,
        transports: cred.transports ? JSON.parse(cred.transports) : undefined,
      })),
      userVerification: 'preferred',
    })

    setChallenge(`auth_${options.challenge}`, options.challenge)

    return NextResponse.json({
      options,
      dailyCodeId: dailyCode.id,
      challengeKey: `auth_${options.challenge}`,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal membuat verifikasi absensi: ' + error.message },
      { status: 500 }
    )
  }
}
