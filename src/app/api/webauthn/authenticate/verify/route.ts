import { NextResponse } from 'next/server'
import { verifyAuthenticationResponse } from '@simplewebauthn/server'
import { prisma } from '@/lib/prisma'
import { getChallenge, deleteChallenge } from '@/lib/webauthnStore'

function getTodayString(): string {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function POST(req: Request) {
  try {
    const { dailyCodeId, response, challengeKey } = await req.json()

    if (!dailyCodeId || !response || !challengeKey) {
      return NextResponse.json(
        { error: 'Parameter absensi tidak lengkap' },
        { status: 400 }
      )
    }

    const expectedChallenge = getChallenge(challengeKey)
    if (!expectedChallenge) {
      return NextResponse.json(
        { error: 'Sesi absensi tidak ditemukan atau kadaluarsa.' },
        { status: 400 }
      )
    }

    const credential = await prisma.credential.findUnique({
      where: { credentialID: response.id },
      include: { member: true },
    })

    if (!credential) {
      return NextResponse.json(
        { error: 'Sidik jari / biometrik ini belum terdaftar di sistem.' },
        { status: 404 }
      )
    }

    const todayStr = getTodayString()

    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        memberId_date: {
          memberId: credential.memberId,
          date: todayStr,
        },
      },
    })

    if (existingAttendance) {
      return NextResponse.json(
        {
          error: `Anggota "${credential.member.name}" sudah melakukan absensi hari ini!`,
          alreadyCheckedIn: true,
          memberName: credential.member.name,
        },
        { status: 400 }
      )
    }

    const host = req.headers.get('host') || 'localhost:3000'
    const protocol = req.headers.get('x-forwarded-proto') || 'http'
    const expectedOrigin = `${protocol}://${host}`
    const expectedRPID = host.split(':')[0]

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin,
      expectedRPID,
      credential: {
        id: credential.credentialID,
        publicKey: Buffer.from(credential.publicKey),
        counter: Number(credential.counter),
      },
    })

    if (verification.verified && verification.authenticationInfo) {
      await prisma.credential.update({
        where: { id: credential.id },
        data: { counter: BigInt(verification.authenticationInfo.newCounter) },
      })

      await prisma.attendance.create({
        data: {
          memberId: credential.memberId,
          dailyCodeId,
          date: todayStr,
        },
      })

      deleteChallenge(challengeKey)

      return NextResponse.json({
        verified: true,
        message: `Absensi Berhasil! Selamat datang, ${credential.member.name} (${credential.member.instrument})`,
        member: {
          name: credential.member.name,
          instrument: credential.member.instrument,
          time: new Date().toLocaleTimeString('id-ID'),
        },
      })
    } else {
      return NextResponse.json(
        { verified: false, error: 'Verifikasi sidik jari tidak valid.' },
        { status: 400 }
      )
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal memproses absensi: ' + error.message },
      { status: 500 }
    )
  }
}
