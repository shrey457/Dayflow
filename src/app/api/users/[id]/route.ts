import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const profile = await db.user.findUnique({
      where: { id },
    });

    if (!profile) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Hide password
    const { password, ...safeProfile } = profile;
    
    // Only Admin or the user themselves can see salary info, but for this app Admin is strictly required for Salary
    if (user.role !== "Admin") {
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
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await request.json();

    const isSalaryUpdate = Object.keys(body).some(key => [
      'monthlyWage', 'yearlyWage', 'workingDaysPerWeek', 'breakTime',
      'basicSalaryPct', 'hraPct', 'pfEmployeePct', 'pfEmployerPct',
      'professionalTax', 'standardAllowancePct', 'performanceBonusPct', 
      'ltaPct', 'fixedAllowancePct'
    ].includes(key));

    if (isSalaryUpdate && user.role !== "Admin") {
      return NextResponse.json({ error: "Forbidden. Admin access required." }, { status: 403 });
    }

    const updatedUser = await db.user.update({
      where: { id },
      data: body,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
