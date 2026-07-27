import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getJakartaDateString } from '@/lib/date'

function generateRandomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

export async function GET() {
  try {
    const dateStr = getJakartaDateString()
    const dailyCode = await prisma.dailyCode.findUnique({
      where: { date: dateStr },
    })

    return NextResponse.json({
      date: dateStr,
      code: dailyCode ? dailyCode.code : null,
      id: dailyCode ? dailyCode.id : null,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal mengambil kode harian: ' + error.message },
      { status: 500 }
    )
  }
}

export async function POST() {
  try {
    const dateStr = getJakartaDateString()
    const code = generateRandomCode()

    const dailyCode = await prisma.dailyCode.upsert({
      where: { date: dateStr },
      update: { code },
      create: { date: dateStr, code },
    })

    return NextResponse.json(dailyCode, { status: 200 })
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal meregenerasi kode harian: ' + error.message },
      { status: 500 }
    )
  }
}
