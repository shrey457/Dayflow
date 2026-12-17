import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    let settings = await db.companySettings.findUnique({
      where: { id: 'global' },
    });

    if (!settings) {
      settings = await db.companySettings.create({
        data: {
          id: 'global',
          name: 'Dayflow HRMS',
        },
      });
    }

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Settings GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'Admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const name =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 120)
        : 'Dayflow HRMS';

    let logoUrl: string | null = null;
    if (typeof body.logoUrl === 'string' && body.logoUrl.trim()) {
      const candidate = body.logoUrl.trim();
      const isDataImage =
        /^data:image\/(png|jpeg|jpg|webp|svg\+xml|gif);base64,/i.test(candidate) &&
        candidate.length <= 3_000_000;
      const isHttpsUrl = /^https:\/\/.+/i.test(candidate) && candidate.length <= 2048;
      if (!isDataImage && !isHttpsUrl) {
        return NextResponse.json(
          { error: 'Invalid logo URL or image exceeds size limit (2MB).' },
          { status: 400 }
        );
      }
      logoUrl = candidate;
    }

    const primaryColor =
      typeof body.primaryColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(body.primaryColor.trim())
        ? body.primaryColor.trim()
        : '#4f46e5';

    const settings = await db.companySettings.upsert({
      where: { id: 'global' },
      update: {
        name,
        logoUrl,
        primaryColor,
      },
      create: {
        id: 'global',
        name,
        logoUrl,
        primaryColor,
      },
    });

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error('Settings POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
