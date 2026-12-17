import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { sanitizeUser, signToken } from '@/lib/auth';
import { cookies } from 'next/headers';

// Best-effort in-memory rate limiter for brute-force protection per server instance
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

function getClientKey(req: Request, identifier: string): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  return `${forwarded}:${identifier.toLowerCase()}`;
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawIdentifier = typeof body.employeeId === 'string' ? body.employeeId.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!rawIdentifier || !password || rawIdentifier.length > 254 || password.length > 128) {
      return NextResponse.json(
        { error: 'Login ID/Email and password are required' },
        { status: 400 }
      );
    }

    const rateKey = getClientKey(req, rawIdentifier);
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { error: 'Too many failed login attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const user = await db.user.findFirst({
      where: {
        OR: [
          { employeeId: rawIdentifier },
          { email: rawIdentifier.toLowerCase() },
          { email: rawIdentifier },
        ],
      },
    });

    if (!user) {
      recordFailure(rateKey);
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      recordFailure(rateKey);
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    loginAttempts.delete(rateKey);
    const token = signToken({ id: user.id, role: user.role, employeeId: user.employeeId });

    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/',
    });

    return NextResponse.json({ user: sanitizeUser(user) }, { status: 200 });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
