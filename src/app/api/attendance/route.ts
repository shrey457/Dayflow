import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, getTodayUtcDate, parseUtcDate } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const dateQuery = searchParams.get('date');
    const monthQuery = searchParams.get('month');

    if (session.role === 'Admin') {
      const dateObj = (dateQuery ? parseUtcDate(dateQuery) : null) ?? getTodayUtcDate();
      const nextDay = new Date(dateObj);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);

      const attendance = await db.attendance.findMany({
        where: {
          date: {
            gte: dateObj,
            lt: nextDay,
          },
        },
        include: { user: { select: { name: true, employeeId: true, role: true } } },
        orderBy: { checkInTime: 'asc' },
      });

      return NextResponse.json({ attendance });
    }

    let startDate: Date;
    let endDate: Date;
    if (monthQuery && /^\d{4}-\d{2}$/.test(monthQuery)) {
      const [yearStr, monthStr] = monthQuery.split('-');
      const year = Number(yearStr);
      const month = Number(monthStr) - 1;
      startDate = new Date(Date.UTC(year, month, 1));
      endDate = new Date(Date.UTC(year, month + 1, 1));
    } else {
      const now = new Date();
      startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    }

    const attendance = await db.attendance.findMany({
      where: {
        userId: session.id,
        date: {
          gte: startDate,
          lt: endDate,
        },
      },
      orderBy: { date: 'desc' },
    });

    const leaves = await db.leaveRequest.findMany({
      where: {
        userId: session.id,
        status: 'Approved',
        startDate: { lt: endDate },
        endDate: { gte: startDate },
      },
    });

    let leavesCount = 0;
    let unpaidLeavesCount = 0;
    const lastDayOfMonth = new Date(endDate.getTime() - 24 * 60 * 60 * 1000);

    leaves.forEach((leave) => {
      const current = new Date(Math.max(leave.startDate.getTime(), startDate.getTime()));
      const end = new Date(Math.min(leave.endDate.getTime(), lastDayOfMonth.getTime()));
      while (current <= end) {
        leavesCount++;
        if (leave.type === 'Unpaid') unpaidLeavesCount++;
        current.setUTCDate(current.getUTCDate() + 1);
      }
    });

    const user = await db.user.findUnique({
      where: { id: session.id },
      select: { workingDaysPerWeek: true },
    });
    const workingDaysPerWeek = Math.min(7, Math.max(1, user?.workingDaysPerWeek || 5));

    let totalWorkingDays = 0;
    const checkDate = new Date(startDate);
    while (checkDate < endDate) {
      const day = checkDate.getUTCDay();
      const isoDay = day === 0 ? 7 : day; // Mon=1..Sun=7
      if (isoDay <= workingDaysPerWeek) {
        totalWorkingDays++;
      }
      checkDate.setUTCDate(checkDate.getUTCDate() + 1);
    }

    const daysPresent = attendance.length;
    const missingAttendance = Math.max(0, totalWorkingDays - daysPresent - leavesCount);
    const payableDays = Math.max(0, totalWorkingDays - unpaidLeavesCount - missingAttendance);

    return NextResponse.json({
      attendance,
      summary: {
        daysPresent,
        leavesCount,
        totalWorkingDays,
        payableDays,
      },
    });
  } catch (error) {
    console.error('Attendance GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
