import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, sanitizeUser } from '@/lib/auth';

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const phone = typeof body.phone === 'string' ? body.phone.trim() : undefined;
    const address = typeof body.address === 'string' ? body.address.trim() : undefined;

    const updatedUser = await db.user.update({
      where: { id: session.id },
      data: { phone, address },
    });

    return NextResponse.json({ user: sanitizeUser(updatedUser) }, { status: 200 });
  } catch (error) {
    console.error('Profile PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
