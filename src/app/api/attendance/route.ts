import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const dateQuery = searchParams.get('date'); // YYYY-MM-DD
    const monthQuery = searchParams.get('month'); // YYYY-MM

    let responsePayload: any = { attendance: [] };
    
    if (session.role === 'Admin') {
      // Admin View: All employees for a specific date
      let dateObj = dateQuery ? new Date(dateQuery) : new Date();
      dateObj.setHours(0, 0, 0, 0);
      let nextDay = new Date(dateObj);
      nextDay.setDate(nextDay.getDate() + 1);

      responsePayload.attendance = await db.attendance.findMany({
        where: {
          date: {
            gte: dateObj,
            lt: nextDay
          }
        },
        include: { user: { select: { name: true, employeeId: true, role: true } } },
        orderBy: { checkInTime: 'asc' }
      });
    } else {
      // Employee View: Their own attendance for a specific month
      let startDate, endDate;
      if (monthQuery) {
        const [year, month] = monthQuery.split('-');
        startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
        endDate = new Date(parseInt(year), parseInt(month), 1);
      } else {
        const now = new Date();
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      }

      // Fetch attendance
      const attendance = await db.attendance.findMany({
        where: { 
          userId: session.id,
          date: {
            gte: startDate,
            lt: endDate
          }
        },
        orderBy: { date: 'desc' }
      });

      // Fetch leaves
      const leaves = await db.leaveRequest.findMany({
        where: {
          userId: session.id,
          status: 'Approved',
          OR: [
            { startDate: { gte: startDate, lt: endDate } },
            { endDate: { gte: startDate, lt: endDate } }
          ]
        }
      });
      
      // Calculate leave days inside this month
      let leavesCount = 0;
      let unpaidLeavesCount = 0;
      leaves.forEach(leave => {
        let current = new Date(Math.max(leave.startDate.getTime(), startDate.getTime()));
        const end = new Date(Math.min(leave.endDate.getTime(), endDate.getTime()));
        while (current <= end) {
          leavesCount++;
          if (leave.type === "Unpaid") unpaidLeavesCount++;
          current.setDate(current.getDate() + 1);
        }
      });

      // Calculate total working days in the month
      const user = await db.user.findUnique({ where: { id: session.id }, select: { workingDaysPerWeek: true } });
      const workingDaysPerWeek = user?.workingDaysPerWeek || 5;
      
      let totalWorkingDays = 0;
      let checkDate = new Date(startDate);
      while (checkDate < endDate) {
        const day = checkDate.getDay();
        // Assume working days start from Monday (1)
        if (day >= 1 && day <= workingDaysPerWeek) {
          totalWorkingDays++;
        }
        checkDate.setDate(checkDate.getDate() + 1);
      }

      const daysPresent = attendance.length;
      const missingAttendance = Math.max(0, totalWorkingDays - daysPresent - leavesCount);
      const payableDays = Math.max(0, totalWorkingDays - unpaidLeavesCount - missingAttendance);

      responsePayload = {
        attendance,
        summary: {
          daysPresent,
          leavesCount,
          totalWorkingDays,
          payableDays
        }
      };
    }

    return NextResponse.json(responsePayload);
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
