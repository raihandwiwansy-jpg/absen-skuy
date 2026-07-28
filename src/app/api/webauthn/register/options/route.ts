import { NextResponse } from 'next/server'
import { generateRegistrationOptions } from '@simplewebauthn/server'
import { prisma } from '@/lib/prisma'
import { setChallenge } from '@/lib/webauthnStore'

export async function POST(req: Request) {
  try {
    const { memberId } = await req.json()

    if (!memberId) {
      return NextResponse.json({ error: 'memberId wajib diisi' }, { status: 400 })
    }

    const member = await prisma.member.findUnique({
      where: { id: memberId },
      include: { credentials: true },
    })

    if (!member) {
      return NextResponse.json({ error: 'Anggota tidak ditemukan' }, { status: 404 })
    }

    const host = req.headers.get('host') || 'localhost:3000'
    const rpID = host.split(':')[0]

    const options = await generateRegistrationOptions({
      rpName: 'Absensi Marching Band',
      rpID,
      userID: new Uint8Array(Buffer.from(member.id)),
      userName: member.name,
      userDisplayName: `${member.name} (${member.instrument})`,
      attestationType: 'none',
      excludeCredentials: member.credentials.map((cred) => ({
        id: cred.credentialID,
        transports: cred.transports ? JSON.parse(cred.transports) : undefined,
      })),
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'preferred',
        residentKey: 'preferred',
      },
    })

    setChallenge(`register_${member.id}`, options.challenge)

    return NextResponse.json(options)
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal membuat opsi registrasi: ' + error.message },
      { status: 500 }
    )
  }
}
