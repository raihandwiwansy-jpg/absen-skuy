import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  getJakartaDateString,
  getJakartaTimeString,
  getJakartaReadableDate,
} from '@/lib/date'

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const dateParam = searchParams.get('date')
    const startDateParam = searchParams.get('startDate')
    const endDateParam = searchParams.get('endDate')
    const instrumentParam = searchParams.get('instrument')

    if (dateParam && dateParam !== 'all' && !isValidDate(dateParam)) {
      return NextResponse.json({ error: 'Format tanggal tidak valid.' }, { status: 400 })
    }

    if (
      Boolean(startDateParam) !== Boolean(endDateParam) ||
      (startDateParam && !isValidDate(startDateParam)) ||
      (endDateParam && !isValidDate(endDateParam)) ||
      (startDateParam && endDateParam && startDateParam > endDateParam)
    ) {
      return NextResponse.json({ error: 'Rentang tanggal tidak valid.' }, { status: 400 })
    }

    const where: Prisma.AttendanceWhereInput = {}
    if (dateParam && dateParam !== 'all') {
      where.date = dateParam
    } else if (startDateParam && endDateParam) {
      where.date = { gte: startDateParam, lte: endDateParam }
    }

    if (instrumentParam && instrumentParam !== 'all') {
      where.member = { instrument: instrumentParam }
    }

    const [totalMembersCount, attendances] = await Promise.all([
      prisma.member.count({
        where: instrumentParam && instrumentParam !== 'all'
          ? { instrument: instrumentParam }
          : undefined,
      }),
      prisma.attendance.findMany({
        where,
        include: {
          member: true,
        },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      }),
    ])

    const records = attendances.map((attendance) => ({
      id: attendance.id,
      memberId: attendance.memberId,
      memberName: attendance.member.name,
      instrument: attendance.member.instrument,
      rawDate: attendance.date || getJakartaDateString(attendance.createdAt),
      formattedDate: getJakartaReadableDate(attendance.date || attendance.createdAt),
      time: getJakartaTimeString(attendance.createdAt),
      createdAt: attendance.createdAt.toISOString(),
    }))
    const uniqueMemberIds = new Set(records.map((record) => record.memberId))

    return NextResponse.json({
      totalMembers: totalMembersCount,
      totalPresent: uniqueMemberIds.size,
      totalRecords: records.length,
      records,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
    return NextResponse.json(
      { error: `Gagal mengambil rekap kehadiran: ${message}` },
      { status: 500 }
    )
  }
}
