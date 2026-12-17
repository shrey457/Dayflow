import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const userCount = await db.user.count();
    return NextResponse.json({ needsSetup: userCount === 0 }, { status: 200 });
  } catch (error) {
    console.error('Setup check error:', error);
    return NextResponse.json({ needsSetup: false, error: 'Database unavailable' }, { status: 500 });
  }
}
