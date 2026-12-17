"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  MapPin,
  Phone,
  Mail,
  Building,
  Lock,
  Briefcase,
  FileText,
  ArrowLeft,
  Save,
  Shield,
} from "lucide-react";
import type { UserProfile } from "@/types/hrms";

interface ProfileFormValues {
  about: string;
  skills: string;
  loveAboutJob: string;
  interests: string;
  email: string;
  phone: string;
  location: string;
  department: string;
  nationality: string;
  gender: string;
  maritalStatus: string;
  bankName: string;
  bankAccountNumber: string;
  ifscCode: string;
  panNo: string;
  uanNo: string;
  monthlyWage: number | string;
  yearlyWage: number | string;
  workingDaysPerWeek: number | string;
  breakTime: number | string;
  basicSalaryPct: number | string;
  hraPct: number | string;
  standardAllowancePct: number | string;
  performanceBonusPct: number | string;
  ltaPct: number | string;
  fixedAllowancePct: number | string;
  pfEmployeePct: number | string;
  pfEmployerPct: number | string;
  professionalTax: number | string;
  password: string;
}

function toNum(val: number | string | null | undefined, fallback: number): number {
  if (val === undefined || val === null || val === "") return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default function ProfileViewPage() {
  const params = useParams();
  const id = params?.id as string;

  const [activeTab, setActiveTab] = useState("resume");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const { register, handleSubmit, reset, control } = useForm<ProfileFormValues>();
  const watched = useWatch({ control });

  const monthlyWage = toNum(watched.monthlyWage, 0);
  const basicPct = toNum(watched.basicSalaryPct, 50);
  const hraPct = toNum(watched.hraPct, 50);
  const stdAllowPct = toNum(watched.standardAllowancePct, 0);
  const perfBonusPct = toNum(watched.performanceBonusPct, 0);
  const ltaPct = toNum(watched.ltaPct, 0);
  const pfEmployeePct = toNum(watched.pfEmployeePct, 12);
  const pfEmployerPct = toNum(watched.pfEmployerPct, 12);
  const profTax = toNum(watched.professionalTax, 200);

  const basicSalary = (monthlyWage * basicPct) / 100;
  const hra = (basicSalary * hraPct) / 100;
  const stdAllow = (basicSalary * stdAllowPct) / 100;
  const perfBonus = (basicSalary * perfBonusPct) / 100;
  const lta = (basicSalary * ltaPct) / 100;

  const sumOfComponents = basicSalary + hra + stdAllow + perfBonus + lta;
  const fixedAllow = Math.max(0, monthlyWage - sumOfComponents);

  const pfEmployee = (basicSalary * pfEmployeePct) / 100;
  const pfEmployer = (basicSalary * pfEmployerPct) / 100;
  const totalDeductions = pfEmployee + profTax;
  const estimatedNet = Math.max(0, monthlyWage - totalDeductions);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((res) => (res.ok ? res.json() : { user: null })),
      fetch(`/api/users/${id}`).then((res) => (res.ok ? res.json() : { profile: null })),
    ])
      .then(([authData, profileData]) => {
        setCurrentUser(authData.user);
        if (profileData.profile) {
          const p: UserProfile = profileData.profile;
          setProfile(p);
          reset({
            about: p.about || "",
            skills: p.skills || "",
            loveAboutJob: p.loveAboutJob || "",
            interests: p.interests || "",
            email: p.email || "",
            phone: p.phone || "",
            location: p.location || "",
            department: p.department || "",
            nationality: p.nationality || "",
            gender: p.gender || "",
            maritalStatus: p.maritalStatus || "",
            bankName: p.bankName || "",
            bankAccountNumber: p.bankAccountNumber || "",
            ifscCode: p.ifscCode || "",
            panNo: p.panNo || "",
            uanNo: p.uanNo || "",
            monthlyWage: p.monthlyWage ?? "",
            yearlyWage: p.yearlyWage ?? "",
            workingDaysPerWeek: p.workingDaysPerWeek ?? 5,
            breakTime: p.breakTime ?? 1,
            basicSalaryPct: p.basicSalaryPct ?? 50,
            hraPct: p.hraPct ?? 50,
            standardAllowancePct: p.standardAllowancePct ?? 0,
            performanceBonusPct: p.performanceBonusPct ?? 0,
            ltaPct: p.ltaPct ?? 0,
            fixedAllowancePct: p.fixedAllowancePct ?? 0,
            pfEmployeePct: p.pfEmployeePct ?? 12,
            pfEmployerPct: p.pfEmployerPct ?? 12,
            professionalTax: p.professionalTax ?? 200,
            password: "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [id, reset]);

  const isAdmin = currentUser?.role === "Admin";

  const onSubmit = async (data: ProfileFormValues) => {
    setSaving(true);
    setStatusMsg(null);

    const payload: Record<string, unknown> = {
      about: data.about,
      skills: data.skills,
      loveAboutJob: data.loveAboutJob,
      interests: data.interests,
      email: data.email,
      phone: data.phone,
      location: data.location,
      nationality: data.nationality,
      gender: data.gender,
      maritalStatus: data.maritalStatus,
      bankName: data.bankName,
      bankAccountNumber: data.bankAccountNumber,
      ifscCode: data.ifscCode,
      panNo: data.panNo,
      uanNo: data.uanNo,
    };

    if (data.password && data.password.trim().length > 0) {
      payload.password = data.password.trim();
    }

    if (isAdmin) {
      payload.department = data.department;
      payload.monthlyWage = toNum(data.monthlyWage, 0);
      payload.yearlyWage = toNum(data.yearlyWage, toNum(data.monthlyWage, 0) * 12);
      payload.workingDaysPerWeek = toNum(data.workingDaysPerWeek, 5);
      payload.breakTime = toNum(data.breakTime, 1);
      payload.basicSalaryPct = toNum(data.basicSalaryPct, 50);
      payload.hraPct = toNum(data.hraPct, 50);
      payload.standardAllowancePct = toNum(data.standardAllowancePct, 0);
      payload.performanceBonusPct = toNum(data.performanceBonusPct, 0);
      payload.ltaPct = toNum(data.ltaPct, 0);
      payload.fixedAllowancePct = toNum(data.fixedAllowancePct, 0);
      payload.pfEmployeePct = toNum(data.pfEmployeePct, 12);
      payload.pfEmployerPct = toNum(data.pfEmployerPct, 12);
      payload.professionalTax = toNum(data.professionalTax, 200);
    }

    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (res.ok) {
        setStatusMsg({ type: "success", text: "Changes saved successfully." });
        if (result.profile) {
          setProfile(result.profile);
        }
      } else {
        setStatusMsg({ type: "error", text: result.error || "Failed to update profile." });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading profile...</div>;
  }
  if (!profile) {
    return <div className="py-12 text-center text-sm text-rose-500">Profile not found or unauthorized.</div>;
  }

  const tabs = [
    { id: "resume", label: "Overview & Resume", icon: <FileText size={15} /> },
    { id: "private", label: "Personal & Bank", icon: <Lock size={15} /> },
    ...(isAdmin ? [{ id: "salary", label: "Compensation", icon: <Briefcase size={15} /> }] : []),
    { id: "security", label: "Security", icon: <Shield size={15} /> },
  ];

  return (
    <div className="space-y-6">
      {isAdmin && (
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft size={15} /> Back to People Directory
          </Link>
        </div>
      )}

      {/* Profile Header */}
      <div className="card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <div className="w-20 h-20 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-3xl font-semibold shrink-0 shadow-xs">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
                {profile.name}
              </h1>
              <span className="badge badge-info">{profile.role}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 mt-2 text-xs text-slate-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Building size={13} /> {profile.department || profile.companyName || "General"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail size={13} /> {profile.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone size={13} /> {profile.phone || "No phone"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={13} /> {profile.location || "No location"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center md:items-end shrink-0">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
            Employee ID
          </span>
          <span className="font-mono text-sm font-medium bg-slate-100 dark:bg-zinc-800 px-3 py-1 rounded-lg text-slate-800 dark:text-zinc-200">
            {profile.employeeId}
          </span>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-sm ${
            statusMsg.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
              : "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-zinc-800">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400"
                : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Overview & Resume */}
        {activeTab === "resume" && (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card space-y-2">
              <label className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                About
              </label>
              <textarea
                {...register("about")}
                rows={4}
                className="textarea-field"
                placeholder="Brief bio and background..."
              />
            </div>
            <div className="card space-y-2">
              <label className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Skills & Expertise
              </label>
              <textarea
                {...register("skills")}
                rows={4}
                className="textarea-field"
                placeholder="e.g. TypeScript, Product Design, Operations..."
              />
            </div>
            <div className="card space-y-2">
              <label className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Role Highlights
              </label>
              <textarea
                {...register("loveAboutJob")}
                rows={3}
                className="textarea-field"
                placeholder="What you enjoy most about your role..."
              />
            </div>
            <div className="card space-y-2">
              <label className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Interests
              </label>
              <textarea
                {...register("interests")}
                rows={3}
                className="textarea-field"
                placeholder="Hobbies and outside interests..."
              />
            </div>
          </div>
        )}

        {/* Personal & Bank */}
        {activeTab === "private" && (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
                Contact & Personal Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="input-group">
                  <label className="input-label">Email Address</label>
                  <input {...register("email")} type="email" className="input-field" required />
                </div>
                <div className="input-group">
                  <label className="input-label">Phone Number</label>
                  <input {...register("phone")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="input-label">Location</label>
                  <input {...register("location")} type="text" className="input-field" />
                </div>
                {isAdmin && (
                  <div className="input-group">
                    <label className="input-label">Department</label>
                    <input {...register("department")} type="text" className="input-field" />
                  </div>
                )}
                <div className="input-group">
                  <label className="input-label">Nationality</label>
                  <input {...register("nationality")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="input-label">Gender</label>
                  <select {...register("gender")} className="input-field">
                    <option value="">Select...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="input-group sm:col-span-2">
                  <label className="input-label">Marital Status</label>
                  <select {...register("maritalStatus")} className="input-field">
                    <option value="">Select...</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="card space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
                Banking & Tax Identifiers
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="input-group">
                  <label className="input-label">Bank Name</label>
                  <input {...register("bankName")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="input-label">Account Number</label>
                  <input {...register("bankAccountNumber")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="input-label">IFSC / Routing Code</label>
                  <input {...register("ifscCode")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="input-label">PAN / Tax ID</label>
                  <input {...register("panNo")} type="text" className="input-field" />
                </div>
                <div className="input-group sm:col-span-2">
                  <label className="input-label">UAN Number</label>
                  <input {...register("uanNo")} type="text" className="input-field" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Compensation (Admin) */}
        {activeTab === "salary" && isAdmin && (
          <div className="space-y-5">
            {/* Top Summary & Base Config */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Monthly Gross Wage
                </p>
                <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100 mt-1">
                  ₹{monthlyWage.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="card p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Total Deductions (Employee PF + PT)
                </p>
                <p className="text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                  -₹{totalDeductions.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="card p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Estimated Net Monthly Pay
                </p>
                <p className="text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                  ₹{estimatedNet.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="card space-y-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
                Base Schedule & Wage
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="input-group">
                  <label className="input-label">Monthly Wage (₹)</label>
                  <input {...register("monthlyWage")} type="number" className="input-field tabular-nums" />
                </div>
                <div className="input-group">
                  <label className="input-label">Yearly Wage (₹)</label>
                  <input {...register("yearlyWage")} type="number" className="input-field tabular-nums" />
                </div>
                <div className="input-group">
                  <label className="input-label">Working Days / Week</label>
                  <input
                    {...register("workingDaysPerWeek")}
                    type="number"
                    min={1}
                    max={7}
                    className="input-field tabular-nums"
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Break Time (hrs)</label>
                  <input
                    {...register("breakTime")}
                    type="number"
                    min={0}
                    className="input-field tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-5">
              {/* Salary Components */}
              <div className="card space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
                  Earnings Breakdown
                </h2>

                {[
                  { label: "Basic Salary (% of Wage)", field: "basicSalaryPct" as const, amount: basicSalary },
                  { label: "House Rent Allowance (% of Basic)", field: "hraPct" as const, amount: hra },
                  { label: "Standard Allowance (% of Basic)", field: "standardAllowancePct" as const, amount: stdAllow },
                  { label: "Performance Bonus (% of Basic)", field: "performanceBonusPct" as const, amount: perfBonus },
                  { label: "Leave Travel Allowance (% of Basic)", field: "ltaPct" as const, amount: lta },
                ].map((item) => (
                  <div
                    key={item.field}
                    className="flex items-center justify-between gap-4 py-1.5"
                  >
                    <span className="text-sm text-slate-700 dark:text-zinc-300 flex-1">
                      {item.label}
                    </span>
                    <span className="text-sm font-medium tabular-nums text-slate-900 dark:text-zinc-100 w-28 text-right">
                      ₹{item.amount.toFixed(2)}
                    </span>
                    <div className="w-24 flex items-center gap-1">
                      <input
                        {...register(item.field)}
                        type="number"
                        step="0.01"
                        className="input-field h-8 text-right tabular-nums px-2"
                      />
                      <span className="text-xs text-slate-400">%</span>
                    </div>
                  </div>
                ))}

                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                    Fixed Allowance (Balancing)
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                    ₹{fixedAllow.toFixed(2)} / mo
                  </span>
                </div>
                {sumOfComponents > monthlyWage && (
                  <p className="text-xs text-rose-500">
                    Warning: Components exceed Monthly Wage; Fixed Allowance is clamped to ₹0.
                  </p>
                )}
              </div>

              {/* PF & Tax */}
              <div className="card space-y-5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
                  Provident Fund & Tax Deductions
                </h2>

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-slate-700 dark:text-zinc-300 flex-1">
                      Employee PF (% of Basic)
                    </span>
                    <span className="text-sm font-medium tabular-nums text-slate-900 dark:text-zinc-100 w-28 text-right">
                      ₹{pfEmployee.toFixed(2)}
                    </span>
                    <div className="w-24 flex items-center gap-1">
                      <input
                        {...register("pfEmployeePct")}
                        type="number"
                        step="0.01"
                        className="input-field h-8 text-right tabular-nums px-2"
                      />
                      <span className="text-xs text-slate-400">%</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-slate-700 dark:text-zinc-300 flex-1">
                      Employer PF (% of Basic)
                    </span>
                    <span className="text-sm font-medium tabular-nums text-slate-900 dark:text-zinc-100 w-28 text-right">
                      ₹{pfEmployer.toFixed(2)}
                    </span>
                    <div className="w-24 flex items-center gap-1">
                      <input
                        {...register("pfEmployerPct")}
                        type="number"
                        step="0.01"
                        className="input-field h-8 text-right tabular-nums px-2"
                      />
                      <span className="text-xs text-slate-400">%</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-zinc-800">
                    <span className="text-sm text-slate-700 dark:text-zinc-300 flex-1">
                      Professional Tax (₹ / month)
                    </span>
                    <div className="w-36">
                      <input
                        {...register("professionalTax")}
                        type="number"
                        className="input-field h-8 text-right tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Security */}
        {activeTab === "security" && (
          <div className="card max-w-lg space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
              Update Password
            </h2>
            <div className="input-group">
              <label className="input-label">New Password</label>
              <input
                {...register("password")}
                type="password"
                className="input-field"
                placeholder="Leave blank to keep current password"
                autoComplete="new-password"
              />
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Minimum 6 characters. Only updated if you enter a new value.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 pb-8">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
