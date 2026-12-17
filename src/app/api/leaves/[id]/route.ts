import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'Admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const status = typeof body.status === 'string' ? body.status : '';
    const adminComments =
      typeof body.adminComments === 'string' ? body.adminComments.trim() || null : null;

    if (!['Approved', 'Rejected'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const existing = await db.leaveRequest.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Leave request not found' }, { status: 404 });
    }

    const leave = await db.leaveRequest.update({
      where: { id },
      data: {
        status,
        adminComments,
      },
    });

    return NextResponse.json({ success: true, leave });
  } catch (error) {
    console.error('Leave PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
