import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, parseUtcDate } from '@/lib/auth';

const VALID_LEAVE_TYPES = ['Paid', 'Sick', 'Unpaid'] as const;

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !session.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role === 'Admin') {
      const leaves = await db.leaveRequest.findMany({
        include: { user: { select: { name: true, employeeId: true } } },
        orderBy: { createdAt: 'desc' },
      });

      const allUsers = await db.user.findMany({
        where: { role: 'Employee' },
        select: { id: true, name: true, employeeId: true, leaveRequests: true },
      });

      const allocations = allUsers.map((u) => {
        let takenPaid = 0;
        let takenSick = 0;
        u.leaveRequests
          .filter((l) => l.status === 'Approved')
          .forEach((l) => {
            const days =
              Math.ceil((l.endDate.getTime() - l.startDate.getTime()) / (1000 * 3600 * 24)) + 1;
            if (l.type === 'Paid') takenPaid += days;
            if (l.type === 'Sick') takenSick += days;
          });
        return {
          id: u.id,
          name: u.name,
          employeeId: u.employeeId,
          paidTotal: 24,
          paidTaken: takenPaid,
          paidAvailable: Math.max(0, 24 - takenPaid),
          sickTotal: 7,
          sickTaken: takenSick,
          sickAvailable: Math.max(0, 7 - takenSick),
        };
      });

      return NextResponse.json({ leaves, allocations });
    }

    const leaves = await db.leaveRequest.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: 'desc' },
    });

    let takenPaid = 0;
    let takenSick = 0;
    leaves
      .filter((l) => l.status === 'Approved')
      .forEach((l) => {
        const days =
          Math.ceil((l.endDate.getTime() - l.startDate.getTime()) / (1000 * 3600 * 24)) + 1;
        if (l.type === 'Paid') takenPaid += days;
        if (l.type === 'Sick') takenSick += days;
      });

    return NextResponse.json({
      leaves,
      balances: {
        paid: Math.max(0, 24 - takenPaid),
        sick: Math.max(0, 7 - takenSick),
      },
    });
  } catch (error) {
    console.error('Leaves GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role === 'Admin') {
      return NextResponse.json(
        { error: 'Admins manage leave approvals and cannot submit employee leave requests.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const type = typeof body.type === 'string' ? body.type : '';
    const startStr = typeof body.startDate === 'string' ? body.startDate : '';
    const endStr = typeof body.endDate === 'string' ? body.endDate : '';
    const remarks =
      typeof body.remarks === 'string' ? body.remarks.trim().slice(0, 1000) || null : null;

    if (!type || !startStr || !endStr) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!VALID_LEAVE_TYPES.includes(type as (typeof VALID_LEAVE_TYPES)[number])) {
      return NextResponse.json({ error: 'Invalid leave type' }, { status: 400 });
    }

    const startDate = parseUtcDate(startStr);
    const endDate = parseUtcDate(endStr);

    if (!startDate || !endDate) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    if (endDate < startDate) {
      return NextResponse.json(
        { error: 'End date must be on or after start date' },
        { status: 400 }
      );
    }

    const leave = await db.leaveRequest.create({
      data: {
        userId: session.id,
        type,
        startDate,
        endDate,
        remarks,
        status: 'Pending',
      },
    });

    return NextResponse.json({ success: true, leave }, { status: 201 });
  } catch (error) {
    console.error('Leaves POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
