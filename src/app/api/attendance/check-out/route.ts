import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST() {
  try {
    const session = await getSession();
    if (!session || !session.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existing = await db.attendance.findUnique({
      where: {
        userId_date: {
          userId: session.id,
          date: today,
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'No check-in found for today' }, { status: 400 });
    }

    if (existing.checkOutTime) {
      return NextResponse.json({ error: 'Already checked out for today' }, { status: 400 });
    }

    const attendance = await db.attendance.update({
      where: { id: existing.id },
      data: { checkOutTime: new Date() },
    });

    return NextResponse.json({ attendance }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
