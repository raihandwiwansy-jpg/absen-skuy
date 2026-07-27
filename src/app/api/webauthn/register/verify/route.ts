import { NextResponse } from 'next/server'
import { verifyRegistrationResponse } from '@simplewebauthn/server'
import { prisma } from '@/lib/prisma'
import { getChallenge, deleteChallenge } from '@/lib/webauthnStore'

export async function POST(req: Request) {
  try {
    const { memberId, response } = await req.json()

    if (!memberId || !response) {
      return NextResponse.json(
        { error: 'memberId dan data respon WebAuthn wajib diisi' },
        { status: 400 }
      )
    }

    const expectedChallenge = getChallenge(`register_${memberId}`)

    if (!expectedChallenge) {
      return NextResponse.json(
        { error: 'Sesi registrasi tidak ditemukan atau kadaluarsa' },
        { status: 400 }
      )
    }

    const host = req.headers.get('host') || 'localhost:3000'
    const protocol = req.headers.get('x-forwarded-proto') || 'http'
    const expectedOrigin = `${protocol}://${host}`
    const expectedRPID = host.split(':')[0]

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin,
      expectedRPID,
    })

    if (verification.verified && verification.registrationInfo) {
      const { credential } = verification.registrationInfo

      await prisma.credential.create({
        data: {
          memberId,
          credentialID: credential.id,
          publicKey: Buffer.from(credential.publicKey),
          counter: BigInt(credential.counter),
          transports: credential.transports
            ? JSON.stringify(credential.transports)
            : null,
        },
      })

      deleteChallenge(`register_${memberId}`)

      return NextResponse.json({
        verified: true,
        message: 'Registrasi sidik jari/biometrik berhasil!',
      })
    } else {
      return NextResponse.json(
        { verified: false, error: 'Verifikasi sidik jari gagal.' },
        { status: 400 }
      )
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal memverifikasi registrasi: ' + error.message },
      { status: 500 }
    )
  }
}
