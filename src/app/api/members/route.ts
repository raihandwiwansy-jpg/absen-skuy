import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const members = await prisma.member.findMany({
      include: {
        credentials: {
          select: {
            id: true,
            credentialID: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
    return NextResponse.json(members)
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal mengambil data anggota: ' + error.message },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { name, instrument } = body

    if (!name || !instrument) {
      return NextResponse.json(
        { error: 'Nama dan Instrumen/Seksi wajib diisi' },
        { status: 400 }
      )
    }

    const newMember = await prisma.member.create({
      data: {
        name,
        instrument,
      },
    })

    return NextResponse.json(newMember, { status: 201 })
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal menambah anggota: ' + error.message },
      { status: 500 }
    )
  }
}
