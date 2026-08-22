import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    let leaves;
    let payload: any = {};

    if (session.role === 'Admin') {
      // Admin sees all leaves
      leaves = await db.leaveRequest.findMany({
        include: { user: { select: { name: true, employeeId: true } } },
        orderBy: { createdAt: 'desc' }
      });
      
      // Calculate allocations for all users
      const allUsers = await db.user.findMany({
        select: { id: true, name: true, employeeId: true, leaveRequests: true }
      });
      
      const allocations = allUsers.map(u => {
        let takenPaid = 0;
        let takenSick = 0;
        u.leaveRequests.filter(l => l.status === 'Approved').forEach(l => {
          const days = Math.ceil((l.endDate.getTime() - l.startDate.getTime()) / (1000 * 3600 * 24)) + 1;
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

      payload = { leaves, allocations };
    } else {
      // Employee sees only their own
      leaves = await db.leaveRequest.findMany({
        where: { userId: session.id },
        orderBy: { createdAt: 'desc' }
      });
      
      let takenPaid = 0;
      let takenSick = 0;
      leaves.filter(l => l.status === 'Approved').forEach(l => {
        const days = Math.ceil((l.endDate.getTime() - l.startDate.getTime()) / (1000 * 3600 * 24)) + 1;
        if (l.type === 'Paid') takenPaid += days;
        if (l.type === 'Sick') takenSick += days;
      });

      payload = { 
        leaves, 
        balances: {
          paid: Math.max(0, 24 - takenPaid),
          sick: Math.max(0, 7 - takenSick)
        }
      };
    }

    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { type, startDate, endDate, remarks } = body;

    if (!type || !startDate || !endDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const leave = await db.leaveRequest.create({
      data: {
        userId: session.id,
        type,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        remarks,
        status: 'Pending'
      }
    });

    return NextResponse.json({ success: true, leave });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
