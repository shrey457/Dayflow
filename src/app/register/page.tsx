"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Upload,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  Copy,
  Check,
} from "lucide-react";
import type { CompanySettingsData } from "@/types/hrms";

function createTempPassword(): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export default function UserCreationPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    companyName: "",
    name: "",
    email: "",
    phone: "",
    role: "Employee",
    password: "",
    confirmPassword: "",
  });

  const [isInitialSetup, setIsInitialSetup] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    employeeId: string;
    password: string;
    name: string;
    role: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [settings, setSettings] = useState<CompanySettingsData | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch("/api/auth/setup").then((res) => (res.ok ? res.json() : { needsSetup: false })),
      fetch("/api/auth/me").then((res) => (res.ok ? res.json() : { user: null })),
      fetch("/api/settings").then((res) => (res.ok ? res.json() : { settings: null })),
    ])
      .then(([setupData, authData, settingsData]) => {
        if (!active) return;
        const needsSetup = Boolean(setupData?.needsSetup);
        const isAdmin = authData?.user?.role === "Admin";

        if (!needsSetup && !isAdmin) {
          router.replace(authData?.user ? "/dashboard" : "/login");
          return;
        }

        setIsInitialSetup(needsSetup);
        if (settingsData?.settings) {
          setSettings(settingsData.settings);
        }

        const generated = createTempPassword();
        setFormData((prev) => ({
          ...prev,
          companyName: settingsData?.settings?.name || prev.companyName,
          role: needsSetup ? "Admin" : "Employee",
          password: generated,
          confirmPassword: generated,
        }));
      })
      .finally(() => {
        if (active) setCheckingAccess(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleRegeneratePassword = () => {
    const p = createTempPassword();
    setFormData((prev) => ({ ...prev, password: p, confirmPassword: p }));
  };

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo file size exceeds 2MB limit.");
      return;
    }
    setLogoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoDataUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const generateEmployeeId = () => {
    const companyClean = formData.companyName.trim().replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const company = companyClean.substring(0, 2) || "DF";
    const names = formData.name
      .trim()
      .replace(/[^a-zA-Z\s]/g, "")
      .toUpperCase()
      .split(/\s+/)
      .filter(Boolean);
    let nameInitials = "XX";
    if (names.length >= 2) {
      nameInitials = names[0].substring(0, 2) + names[names.length - 1].substring(0, 2);
    } else if (names[0] && names[0].length >= 2) {
      nameInitials = names[0].substring(0, 4);
    }
    const year = new Date().getFullYear();
    const serial = Math.floor(Math.random() * 9000 + 1000);
    return `${company}${nameInitials}${year}${serial}`;
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    const text = `Employee ID: ${createdCredentials.employeeId}\nPassword: ${createdCredentials.password}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    setCreatedCredentials(null);

    const generatedId = generateEmployeeId();

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: formData.companyName,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          employeeId: generatedId,
          role: isInitialSetup ? "Admin" : formData.role,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");

      if (logoDataUrl) {
        await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.companyName || settings?.name || "Dayflow HRMS",
            logoUrl: logoDataUrl,
            primaryColor: settings?.primaryColor || "#4f46e5",
          }),
        }).catch(() => {});
      }

      setCreatedCredentials({
        employeeId: generatedId,
        password: formData.password,
        name: formData.name,
        role: isInitialSetup ? "Admin" : formData.role,
      });

      if (isInitialSetup) {
        setTimeout(() => router.push("/dashboard"), 1500);
      } else {
        const nextPass = createTempPassword();
        setFormData((prev) => ({
          ...prev,
          name: "",
          email: "",
          phone: "",
          role: "Employee",
          password: nextPass,
          confirmPassword: nextPass,
        }));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setLoading(false);
    }
  };

  if (checkingAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#09090b] text-sm text-slate-500">
        Verifying access...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#09090b] p-4 py-10">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between mb-6">
          {!isInitialSetup ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
            >
              <ArrowLeft size={15} /> Back to People
            </Link>
          ) : (
            <span />
          )}
          <span className="badge badge-info">
            {isInitialSetup ? "Initial Workspace Setup" : "Admin Onboarding"}
          </span>
        </div>

        <div className="card p-7 sm:p-8">
          <div className="flex items-center gap-3.5 pb-6 mb-6 border-b border-slate-100 dark:border-zinc-800">
            {logoDataUrl || settings?.logoUrl ? (
              <Image
                src={logoDataUrl || settings?.logoUrl || ""}
                alt="Logo"
                width={44}
                height={44}
                unoptimized
                className="h-11 w-11 object-contain rounded-lg border border-slate-200 dark:border-zinc-800 p-1"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shrink-0">
                {settings?.name?.charAt(0) || "D"}
              </div>
            )}
            <div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-zinc-100">
                {isInitialSetup ? "Create Admin Account" : "Add Team Member"}
              </h1>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                A unique Employee ID is generated automatically upon creation.
              </p>
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 p-3 rounded-lg flex items-center gap-2 mb-5 text-sm">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {createdCredentials && (
            <div className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20 p-4 rounded-xl mb-6 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 size={16} /> {createdCredentials.role} account created for{" "}
                    {createdCredentials.name}
                  </p>
                  <div className="mt-2 space-y-1 text-xs font-mono">
                    <p>Login ID: {createdCredentials.employeeId}</p>
                    <p>Password: {createdCredentials.password}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="btn btn-secondary h-8 px-2.5 text-xs shrink-0"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              {isInitialSetup && (
                <p className="text-xs mt-2 opacity-80">Redirecting to workspace...</p>
              )}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="input-group">
              <label htmlFor="companyName" className="input-label">
                Company Name
              </label>
              <div className="flex gap-2">
                <input
                  id="companyName"
                  type="text"
                  className="input-field"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleLogoSelect}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-secondary shrink-0 px-3"
                  title={logoFile ? logoFile.name : "Upload company logo"}
                >
                  {logoFile ? (
                    <CheckCircle2 size={16} className="text-emerald-600" />
                  ) : (
                    <Upload size={16} />
                  )}
                  <span className="hidden sm:inline">{logoFile ? "Logo set" : "Logo"}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="input-group">
                <label htmlFor="name" className="input-label">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  className="input-field"
                  placeholder="Jane Doe"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="phone" className="input-label">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="text"
                  className="input-field"
                  placeholder="+1 (555) 000-0000"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="input-group">
                <label htmlFor="email" className="input-label">
                  Work Email
                </label>
                <input
                  id="email"
                  type="email"
                  className="input-field"
                  placeholder="jane@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              {!isInitialSetup && (
                <div className="input-group">
                  <label htmlFor="role" className="input-label">
                    Role
                  </label>
                  <select
                    id="role"
                    className="input-field"
                    value={formData.role}
                    onChange={handleChange}
                  >
                    <option value="Employee">Employee</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="input-group">
                <label htmlFor="password" className="input-label">
                  Temporary Password
                </label>
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <input
                      id="password"
                      type={showPwd ? "text" : "password"}
                      className="input-field pr-9 font-mono text-xs"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleRegeneratePassword}
                    title="Generate new password"
                    className="btn btn-secondary px-2.5 h-10"
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="confirmPassword" className="input-label">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPwd ? "text" : "password"}
                  className="input-field font-mono text-xs"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="pt-2">
              <button type="submit" className="btn btn-primary w-full h-10" disabled={loading}>
                {loading
                  ? "Creating account..."
                  : isInitialSetup
                  ? "Create Admin Account"
                  : "Create Employee Account"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
