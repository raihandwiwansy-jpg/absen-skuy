import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  getJakartaDateString,
  getJakartaTimeString,
  getJakartaReadableDate,
  normalizeToJakartaDateString,
} from '@/lib/date'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const dateParam = searchParams.get('date') // e.g. '2026-07-28' or 'all'
    const startDateParam = searchParams.get('startDate') // e.g. '2026-07-28'
    const endDateParam = searchParams.get('endDate') // e.g. '2026-08-17'
    const instrumentParam = searchParams.get('instrument')

    const totalMembersCount = await prisma.member.count()

    let whereClause: any = {}

    if (dateParam && dateParam !== 'all') {
      whereClause.OR = [
        { date: dateParam },
        // Fallback audit audit: jika tanggal tersimpan dengan format ISO/UTC lama
        {
          createdAt: {
            gte: new Date(`${dateParam}T00:00:00.000Z`),
            lte: new Date(`${dateParam}T23:59:59.999Z`),
          },
        },
      ]
    } else if (startDateParam && endDateParam) {
      whereClause.OR = [
        {
          date: {
            gte: startDateParam,
            lte: endDateParam,
          },
        },
        {
          createdAt: {
            gte: new Date(`${startDateParam}T00:00:00.000Z`),
            lte: new Date(`${endDateParam}T23:59:59.999Z`),
          },
        },
      ]
    }

    if (instrumentParam && instrumentParam !== 'all') {
      whereClause.member = {
        instrument: instrumentParam,
      }
    }

    const attendances = await prisma.attendance.findMany({
      where: whereClause,
      include: {
        member: true,
        dailyCode: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Formatting data rekap
    const records = attendances.map((att) => {
      const jakartaDateStr = normalizeToJakartaDateString(att.date || att.createdAt)
      return {
        id: att.id,
        memberId: att.memberId,
        memberName: att.member.name,
        instrument: att.member.instrument,
        rawDate: jakartaDateStr,
        formattedDate: getJakartaReadableDate(att.createdAt),
        time: getJakartaTimeString(att.createdAt),
        createdAt: att.createdAt.toISOString(),
      }
    })

    // Distinct present members count in filtered result
    const uniqueMemberIds = new Set(records.map((r) => r.memberId))

    return NextResponse.json({
      totalMembers: totalMembersCount,
      totalPresent: uniqueMemberIds.size,
      totalRecords: records.length,
      records,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Gagal mengambil rekap kehadiran: ' + error.message },
      { status: 500 }
    )
  }
}
