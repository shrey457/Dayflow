import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    let settings = await db.companySettings.findUnique({
      where: { id: 'global' }
    });

    // If no settings exist yet, create defaults
    if (!settings) {
      settings = await db.companySettings.create({
        data: {
          id: 'global',
          name: 'Dayflow HRMS',
        }
      });
    }

    return NextResponse.json({ settings });
  } catch (error) {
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
    const { name, logoUrl, primaryColor } = body;

    const settings = await db.companySettings.upsert({
      where: { id: 'global' },
      update: {
        name,
        logoUrl,
        primaryColor
      },
      create: {
        id: 'global',
        name: name || 'Dayflow HRMS',
        logoUrl,
        primaryColor: primaryColor || '#6366f1'
      }
    });

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
