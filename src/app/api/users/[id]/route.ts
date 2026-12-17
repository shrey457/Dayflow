import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getSession, sanitizeUser } from '@/lib/auth';

const SALARY_FIELDS = [
  'monthlyWage',
  'yearlyWage',
  'workingDaysPerWeek',
  'breakTime',
  'basicSalaryPct',
  'hraPct',
  'pfEmployeePct',
  'pfEmployerPct',
  'professionalTax',
  'standardAllowancePct',
  'performanceBonusPct',
  'ltaPct',
  'fixedAllowancePct',
] as const;

const SELF_STRING_FIELDS = [
  'phone',
  'address',
  'location',
  'about',
  'skills',
  'loveAboutJob',
  'interests',
  'certifications',
  'nationality',
  'gender',
  'maritalStatus',
  'bankAccountNumber',
  'bankName',
  'ifscCode',
  'panNo',
  'uanNo',
] as const;

const ADMIN_STRING_FIELDS = ['name', 'companyName', 'department', 'managerId'] as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;

    if (user.role !== 'Admin' && user.id !== id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const profile = await db.user.findUnique({
      where: { id },
    });

    if (!profile) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const safeProfile = sanitizeUser(profile);

    if (user.role !== 'Admin') {
      safeProfile.monthlyWage = null;
      safeProfile.yearlyWage = null;
      safeProfile.workingDaysPerWeek = null;
      safeProfile.breakTime = null;
      safeProfile.basicSalaryPct = null;
      safeProfile.hraPct = null;
      safeProfile.pfEmployeePct = null;
      safeProfile.pfEmployerPct = null;
      safeProfile.professionalTax = null;
      safeProfile.standardAllowancePct = null;
      safeProfile.performanceBonusPct = null;
      safeProfile.ltaPct = null;
      safeProfile.fixedAllowancePct = null;
    }

    return NextResponse.json({ profile: safeProfile });
  } catch (error) {
    console.error('User GET error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    if (user.role !== 'Admin' && user.id !== id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body: Record<string, unknown> = await request.json();

    const hasSalaryFields = SALARY_FIELDS.some(
      (key) => body[key] !== undefined && body[key] !== null
    );
    if (hasSalaryFields && user.role !== 'Admin') {
      return NextResponse.json(
        { error: 'Forbidden. Admin access required.' },
        { status: 403 }
      );
    }

    const updateData: Record<string, unknown> = {};

    for (const field of SELF_STRING_FIELDS) {
      if (field in body) {
        const val = body[field];
        updateData[field] = typeof val === 'string' ? val.trim() || null : null;
      }
    }

    if (typeof body.email === 'string' && body.email.trim()) {
      const normalizedEmail = body.email.trim().toLowerCase();
      const conflict = await db.user.findFirst({
        where: { email: normalizedEmail, NOT: { id } },
        select: { id: true },
      });
      if (conflict) {
        return NextResponse.json({ error: 'Email is already in use' }, { status: 400 });
      }
      updateData.email = normalizedEmail;
    }

    if (typeof body.password === 'string' && body.password.trim().length > 0) {
      if (body.password.trim().length < 6) {
        return NextResponse.json(
          { error: 'Password must be at least 6 characters' },
          { status: 400 }
        );
      }
      updateData.password = await bcrypt.hash(body.password.trim(), 10);
    }

    if (user.role === 'Admin') {
      for (const field of ADMIN_STRING_FIELDS) {
        if (field in body) {
          const val = body[field];
          if (field === 'name') {
            if (typeof val === 'string' && val.trim()) {
              updateData.name = val.trim();
            }
          } else {
            updateData[field] = typeof val === 'string' ? val.trim() || null : null;
          }
        }
      }

      if (body.role === 'Admin' || body.role === 'Employee') {
        updateData.role = body.role;
      }

      for (const field of SALARY_FIELDS) {
        if (field in body && body[field] !== undefined && body[field] !== null && body[field] !== '') {
          const num = Number(body[field]);
          if (Number.isFinite(num) && num >= 0) {
            if (field === 'workingDaysPerWeek' || field === 'breakTime') {
              updateData[field] = Math.round(num);
            } else {
              updateData[field] = num;
            }
          }
        }
      }
    }

    const updated = await db.user.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, profile: sanitizeUser(updated) });
  } catch (error) {
    console.error('User PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
