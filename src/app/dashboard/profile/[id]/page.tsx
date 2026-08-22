"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { MapPin, Phone, Mail, Building, User, Lock, Briefcase, FileText } from "lucide-react";

export default function ProfileViewPage() {
  const params = useParams();
  const id = params?.id as string;
  
  const [activeTab, setActiveTab] = useState("resume");
  const [profile, setProfile] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, watch, reset, control } = useForm();

  // Salary watches
  const monthlyWage = watch("monthlyWage") || 0;
  const yearlyWage = watch("yearlyWage") || 0;
  
  // Percentages
  const basicPct = watch("basicSalaryPct") || 50;
  const hraPct = watch("hraPct") || 50;
  const stdAllowPct = watch("standardAllowancePct") || 0;
  const perfBonusPct = watch("performanceBonusPct") || 0;
  const ltaPct = watch("ltaPct") || 0;
  const fixedAllowPct = watch("fixedAllowancePct") || 0;
  
  const pfEmployeePct = watch("pfEmployeePct") || 12;
  const pfEmployerPct = watch("pfEmployerPct") || 12;
  const profTax = watch("professionalTax") || 200;

  // Auto Calculations (all percentages of Basic Salary except Basic which is % of Monthly Wage)
  const basicSalary = (monthlyWage * basicPct) / 100;
  const hra = (basicSalary * hraPct) / 100;
  const stdAllow = (basicSalary * stdAllowPct) / 100;
  const perfBonus = (basicSalary * perfBonusPct) / 100;
  const lta = (basicSalary * ltaPct) / 100;
  
  // Fixed Allowance is the balancing figure
  const sumOfComponents = basicSalary + hra + stdAllow + perfBonus + lta;
  const fixedAllow = Math.max(0, monthlyWage - sumOfComponents);

  const pfEmployee = (basicSalary * pfEmployeePct) / 100;
  const pfEmployer = (basicSalary * pfEmployerPct) / 100;

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then(res => res.json()),
      fetch(`/api/users/${id}`).then(res => res.json())
    ]).then(([authData, profileData]) => {
      setCurrentUser(authData.user);
      if (profileData.profile) {
        setProfile(profileData.profile);
        reset(profileData.profile);
      }
    }).finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (data: any) => {
    setSaving(true);
    // Convert numeric fields appropriately
    const payload = {
      ...data,
      monthlyWage: Number(data.monthlyWage),
      yearlyWage: Number(data.yearlyWage),
      workingDaysPerWeek: Number(data.workingDaysPerWeek),
      breakTime: Number(data.breakTime),
      basicSalaryPct: Number(data.basicSalaryPct),
      hraPct: Number(data.hraPct),
      standardAllowancePct: Number(data.standardAllowancePct),
      performanceBonusPct: Number(data.performanceBonusPct),
      ltaPct: Number(data.ltaPct),
      fixedAllowancePct: Number(data.fixedAllowancePct),
      pfEmployeePct: Number(data.pfEmployeePct),
      pfEmployerPct: Number(data.pfEmployerPct),
      professionalTax: Number(data.professionalTax),
    };

    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        alert("Profile updated successfully");
        setProfile((prev: any) => ({ ...prev, ...payload }));
      }
      else alert((await res.json()).error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-500 animate-pulse">Loading Profile...</div>;
  if (!profile) return <div className="p-12 text-center text-danger">Profile not found.</div>;

  const isAdmin = currentUser?.role === "Admin";
  const tabs = [
    { id: "resume", label: "Resume", icon: <FileText size={16}/> },
    { id: "private", label: "Private Info", icon: <Lock size={16}/> },
    ...(isAdmin ? [{ id: "salary", label: "Salary Info", icon: <Briefcase size={16}/> }] : []),
    { id: "security", label: "Security", icon: <Lock size={16}/> }
  ];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="card mb-6 flex flex-col md:flex-row items-center gap-8 !bg-white/80 dark:!bg-[#151515]/80 backdrop-blur-md">
        <div className="w-28 h-28 rounded-full bg-primary text-white flex items-center justify-center text-5xl font-bold shadow-lg shadow-primary/20 shrink-0">
          {profile.name.charAt(0)}
        </div>
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">{profile.name}</h1>
          <p className="text-slate-500 font-medium mb-4 flex items-center justify-center md:justify-start gap-4">
            <span className="flex items-center gap-1"><Briefcase size={14}/> {profile.role}</span>
            <span className="flex items-center gap-1"><Building size={14}/> {profile.companyName || "No Company"}</span>
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1"><Mail size={14}/> {profile.email}</span>
            <span className="flex items-center gap-1"><Phone size={14}/> {profile.phone || "No Phone"}</span>
            <span className="flex items-center gap-1"><MapPin size={14}/> {profile.location || "No Location"}</span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-slate-400 uppercase tracking-widest mb-1">Login ID</p>
          <p className="font-mono bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded text-sm">{profile.employeeId}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-2 mb-6 border-b border-slate-200 dark:border-slate-800 pb-2">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap ${
              activeTab === tab.id 
                ? "text-primary border-b-2 border-primary bg-primary/5" 
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* RESUME TAB */}
        {activeTab === "resume" && (
          <div className="grid md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-2">
            <div className="card">
              <h3 className="font-bold mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">About Me</h3>
              <textarea {...register("about")} className="input-field min-h-[120px]" placeholder="Write something about yourself..."></textarea>
            </div>
            <div className="card">
              <h3 className="font-bold mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">Skills</h3>
              <textarea {...register("skills")} className="input-field min-h-[120px]" placeholder="E.g. React, Node.js, Design..."></textarea>
            </div>
            <div className="card">
              <h3 className="font-bold mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">What I love about my job</h3>
              <textarea {...register("loveAboutJob")} className="input-field min-h-[100px]" placeholder="..."></textarea>
            </div>
            <div className="card">
              <h3 className="font-bold mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">Interests & Hobbies</h3>
              <textarea {...register("interests")} className="input-field min-h-[100px]" placeholder="..."></textarea>
            </div>
          </div>
        )}

        {/* PRIVATE INFO TAB */}
        {activeTab === "private" && (
          <div className="grid md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-2">
            <div className="card">
              <h3 className="font-bold mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">Contact & Personal</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="input-group">
                  <label className="text-xs text-slate-500">Email Address</label>
                  <input {...register("email")} type="email" className="input-field" required />
                </div>
                <div className="input-group">
                  <label className="text-xs text-slate-500">Phone Number</label>
                  <input {...register("phone")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="text-xs text-slate-500">Nationality</label>
                  <input {...register("nationality")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="text-xs text-slate-500">Gender</label>
                  <select {...register("gender")} className="input-field">
                    <option value="">Select...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="input-group col-span-2">
                  <label className="text-xs text-slate-500">Marital Status</label>
                  <select {...register("maritalStatus")} className="input-field">
                    <option value="">Select...</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="font-bold mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">Bank Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="input-group">
                  <label className="text-xs text-slate-500">Bank Name</label>
                  <input {...register("bankName")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="text-xs text-slate-500">Account Number</label>
                  <input {...register("bankAccountNumber")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="text-xs text-slate-500">IFSC Code</label>
                  <input {...register("ifscCode")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="text-xs text-slate-500">PAN Number</label>
                  <input {...register("panNo")} type="text" className="input-field" />
                </div>
                <div className="input-group">
                  <label className="text-xs text-slate-500">UAN Number</label>
                  <input {...register("uanNo")} type="text" className="input-field" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SALARY INFO TAB (Admin Only) */}
        {activeTab === "salary" && isAdmin && (
          <div className="card !bg-[#121212] !border-slate-800 text-slate-200 animate-in fade-in slide-in-from-bottom-2 p-8">
            {/* Header Configuration */}
            <div className="grid md:grid-cols-2 gap-12 mb-12 border-b border-slate-800 pb-12">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <label className="w-32 text-slate-400 font-medium">Month Wage</label>
                  <div className="flex-1 flex items-center border-b border-slate-600 focus-within:border-primary transition-colors">
                    <input {...register("monthlyWage")} type="number" className="w-full bg-transparent p-2 text-right font-mono outline-none" />
                  </div>
                  <span className="text-slate-500 w-20">/ Month</span>
                </div>
                <div className="flex items-center gap-4">
                  <label className="w-32 text-slate-400 font-medium">Yearly wage</label>
                  <div className="flex-1 flex items-center border-b border-slate-600 focus-within:border-primary transition-colors">
                    <input {...register("yearlyWage")} type="number" className="w-full bg-transparent p-2 text-right font-mono outline-none" />
                  </div>
                  <span className="text-slate-500 w-20">/ Yearly</span>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <label className="w-48 text-slate-400 font-medium">No of working days in a week:</label>
                  <div className="flex-1 border-b border-slate-600 focus-within:border-primary transition-colors">
                    <input {...register("workingDaysPerWeek")} type="number" className="w-full bg-transparent p-2 outline-none text-right" />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <label className="w-48 text-slate-400 font-medium text-sm">Break Time:</label>
                  <div className="flex-1 border-b border-slate-600 focus-within:border-primary transition-colors">
                    <input {...register("breakTime")} type="number" className="w-full bg-transparent p-2 outline-none text-right" />
                  </div>
                  <span className="text-slate-500 text-sm">/ hrs</span>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-12">
              {/* Left Column: Salary Components */}
              <div>
                <h3 className="font-medium text-lg mb-6 text-slate-100 border-b border-slate-800 pb-2">Salary Components</h3>
                
                <div className="space-y-6">
                  {/* Basic Salary */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">Basic Salary</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1">
                        {basicSalary.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 border-b border-slate-600 focus-within:border-primary">
                        <input {...register("basicSalaryPct")} type="number" step="0.01" className="w-full bg-transparent text-right font-mono text-sm outline-none px-1 pb-1" />
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">Define Basic salary from company cost compute it based on monthly Wages</p>
                  </div>

                  {/* HRA */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">House Rent Allowance</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1">
                        {hra.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 border-b border-slate-600 focus-within:border-primary">
                        <input {...register("hraPct")} type="number" step="0.01" className="w-full bg-transparent text-right font-mono text-sm outline-none px-1 pb-1" />
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">HRA provided to employees 50% of the basic salary</p>
                  </div>

                  {/* Standard Allowance */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">Standard Allowance</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1">
                        {stdAllow.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 border-b border-slate-600 focus-within:border-primary">
                        <input {...register("standardAllowancePct")} type="number" step="0.01" className="w-full bg-transparent text-right font-mono text-sm outline-none px-1 pb-1" />
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">A standard allowance is a predetermined, fixed amount provided to employee as part of their salary</p>
                  </div>

                  {/* Performance Bonus */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">Performance Bonus</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1">
                        {perfBonus.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 border-b border-slate-600 focus-within:border-primary">
                        <input {...register("performanceBonusPct")} type="number" step="0.01" className="w-full bg-transparent text-right font-mono text-sm outline-none px-1 pb-1" />
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">Variable amount paid during payroll. The value defined by the company and calculated as a % of the basic salary</p>
                  </div>

                  {/* Leave Travel Allowance */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">Leave Travel Allowance</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1">
                        {lta.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 border-b border-slate-600 focus-within:border-primary">
                        <input {...register("ltaPct")} type="number" step="0.01" className="w-full bg-transparent text-right font-mono text-sm outline-none px-1 pb-1" />
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">LTA is paid by the company to employees to cover their travel expenses. and calculated as a % of the basic salary</p>
                  </div>

                  {/* Fixed Allowance (Auto Computed) */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">Fixed Allowance</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1 text-primary">
                        {fixedAllow.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 px-1 pb-1 text-right font-mono text-sm text-slate-500">
                        Auto
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">Fixed allowance portion of wages is determined after calculating all salary components (Wage - Sum of Components)</p>
                    {sumOfComponents > monthlyWage && (
                      <p className="text-[10px] text-red-400 mt-1">Warning: Components exceed Monthly Wage. Fixed allowance is clamped to 0.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: PF & Tax */}
              <div>
                <h3 className="font-medium text-lg mb-6 text-slate-100 border-b border-slate-800 pb-2">Provident Fund (PF) Contribution</h3>
                <div className="space-y-6 mb-12">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">Employee</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1">
                        {pfEmployee.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 border-b border-slate-600 focus-within:border-primary">
                        <input {...register("pfEmployeePct")} type="number" step="0.01" className="w-full bg-transparent text-right font-mono text-sm outline-none px-1 pb-1" />
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">PF is calculated based on the basic salary</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <label className="flex-1 text-sm font-medium">Employe'r</label>
                      <div className="w-32 border-b border-slate-600 text-right font-mono text-sm px-1 pb-1">
                        {pfEmployer.toFixed(2)}
                      </div>
                      <span className="text-xs text-slate-500 w-16">₹ / month</span>
                      <div className="w-20 border-b border-slate-600 focus-within:border-primary">
                        <input {...register("pfEmployerPct")} type="number" step="0.01" className="w-full bg-transparent text-right font-mono text-sm outline-none px-1 pb-1" />
                      </div>
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                    <p className="text-[10px] text-slate-500">PF is calculated based on the basic salary</p>
                  </div>
                </div>

                <h3 className="font-medium text-lg mb-6 text-slate-100 border-b border-slate-800 pb-2">Tax Deductions</h3>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="flex-1 text-sm font-medium">Professional Tax</label>
                    <div className="w-32 border-b border-slate-600 focus-within:border-primary text-right font-mono text-sm px-1 pb-1">
                      <input {...register("professionalTax")} type="number" className="w-full bg-transparent text-right outline-none" />
                    </div>
                    <span className="text-xs text-slate-500 w-16">₹ / month</span>
                    {/* Placeholder space for alignment with % column above */}
                    <div className="w-20"></div>
                    <div className="w-2"></div>
                  </div>
                  <p className="text-[10px] text-slate-500">Professional Tax deducted from the Gross salary</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECURITY TAB */}
        {activeTab === "security" && (
          <div className="card max-w-xl animate-in fade-in slide-in-from-bottom-2">
            <h3 className="font-bold mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200">Change Password</h3>
            <div className="input-group mb-4">
              <label className="text-sm font-medium text-slate-700">New Password</label>
              <input {...register("password")} type="password" className="input-field" placeholder="Leave blank to keep current" />
            </div>
          </div>
        )}

        <div className="mt-8 flex justify-end pb-12">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
