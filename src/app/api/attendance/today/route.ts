import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, getTodayUtcDate } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !session.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = getTodayUtcDate();

    const attendance = await db.attendance.findUnique({
      where: {
        userId_date: {
          userId: session.id,
          date: today,
        },
      },
    });

    return NextResponse.json({ attendance });
  } catch (error) {
    console.error('Attendance today error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
