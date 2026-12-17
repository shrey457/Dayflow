import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getSession, sanitizeUser, signToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const userCount = await db.user.count();
    const isInitialSetup = userCount === 0;

    if (!isInitialSetup) {
      const session = await getSession();
      if (!session || session.role !== 'Admin') {
        return NextResponse.json(
          { error: 'Unauthorized. Only Admins can create new users.' },
          { status: 403 }
        );
      }
    }

    const body = await req.json();
    const employeeId = typeof body.employeeId === 'string' ? body.employeeId.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : undefined;
    const phone = typeof body.phone === 'string' ? body.phone.trim() : undefined;
    const address = typeof body.address === 'string' ? body.address.trim() : undefined;
    const requestedRole = body.role === 'Admin' ? 'Admin' : 'Employee';
    const role = isInitialSetup ? 'Admin' : requestedRole;

    if (!employeeId || !email || !password || !name) {
      return NextResponse.json(
        { error: 'Employee ID, name, email, and password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: 'Password must be between 6 and 128 characters.' },
        { status: 400 }
      );
    }

    if (name.length > 120 || email.length > 254 || employeeId.length > 64) {
      return NextResponse.json(
        { error: 'One or more fields exceed the maximum allowed length.' },
        { status: 400 }
      );
    }

    const existingUser = await db.user.findFirst({
      where: {
        OR: [{ email }, { employeeId }],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email or employee ID already exists' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await db.user.create({
      data: {
        employeeId,
        email,
        password: hashedPassword,
        role,
        name,
        companyName: companyName || null,
        phone: phone || null,
        address: address || null,
      },
    });

    if (isInitialSetup) {
      if (companyName) {
        await db.companySettings.upsert({
          where: { id: 'global' },
          update: { name: companyName },
          create: { id: 'global', name: companyName },
        });
      }

      const token = signToken({ id: user.id, role: user.role, employeeId: user.employeeId });
      const cookieStore = await cookies();
      cookieStore.set('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24,
        path: '/',
      });
    }

    return NextResponse.json({ user: sanitizeUser(user), isInitialSetup }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
