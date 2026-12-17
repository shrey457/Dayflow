import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';

const DEV_FALLBACK_SECRET = 'dayflow-dev-secret-change-in-production';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set (min 16 characters) in production.');
  }
  return secret || DEV_FALLBACK_SECRET;
}

export interface SessionPayload {
  id: string;
  role: string;
  employeeId: string;
}

export function signToken(payload: SessionPayload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '1d' });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      'id' in decoded &&
      'role' in decoded &&
      'employeeId' in decoded
    ) {
      return {
        id: String(decoded.id),
        role: String(decoded.role),
        employeeId: String(decoded.employeeId),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;

  // Verify the user still exists and use their live role from the database
  const liveUser = await db.user.findUnique({
    where: { id: payload.id },
    select: { id: true, role: true, employeeId: true },
  });
  if (!liveUser) return null;

  return {
    id: liveUser.id,
    role: liveUser.role,
    employeeId: liveUser.employeeId,
  };
}

export async function authMiddleware(req: NextRequest): Promise<SessionPayload | null> {
  const token = req.cookies.get('token')?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function sanitizeUser<T extends { password?: string | null }>(
  user: T
): Omit<T, 'password'> {
  const safe = { ...user };
  delete safe.password;
  return safe;
}

export function getTodayUtcDate(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function parseUtcDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const d = new Date(Date.UTC(year, month, day));
    if (!Number.isNaN(d.getTime())) return d;
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}
