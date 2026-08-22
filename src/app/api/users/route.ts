import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'Admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const users = await db.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: { 
        id: true, employeeId: true, name: true, email: true, role: true, phone: true, createdAt: true,
        attendances: {
          where: { date: today },
          select: { status: true, checkOutTime: true }
        }
      }
    });
    return NextResponse.json({ users });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
