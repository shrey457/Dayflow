"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, ArrowRight } from "lucide-react";
import type { CompanySettingsData } from "@/types/hrms";

export default function LoginPage() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<CompanySettingsData | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.settings) setSettings(d.settings);
      })
      .catch(() => {});

    fetch("/api/auth/setup")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.needsSetup) setNeedsSetup(true);
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to login");

      router.push(data.user?.role === "Admin" ? "/dashboard" : "/dashboard/attendance");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] dark:bg-[#09090b] p-4">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center text-center mb-8">
          {settings?.logoUrl ? (
            <Image
              src={settings.logoUrl}
              alt="Company logo"
              width={160}
              height={48}
              unoptimized
              className="h-11 w-auto object-contain mb-4 rounded-lg"
            />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm mb-4">
              {settings?.name?.charAt(0) || "D"}
            </div>
          )}
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Sign in to {settings?.name || "Dayflow"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Enter your employee ID or work email to continue.
          </p>
        </div>

        <div className="card p-7">
          {error && (
            <div className="bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 p-3 rounded-lg flex items-center gap-2.5 mb-5 text-sm">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="input-group">
              <label htmlFor="employeeId" className="input-label">
                Employee ID or Email
              </label>
              <input
                id="employeeId"
                type="text"
                className="input-field"
                placeholder="ADM001 or name@company.com"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="password" className="input-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="input-field pr-10"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full h-10 mt-2"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight size={15} />}
            </button>
          </form>

          {needsSetup && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-zinc-800 text-center text-xs text-slate-500 dark:text-zinc-400">
              First time running Dayflow?{" "}
              <Link
                href="/register"
                className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
              >
                Create initial Admin account
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
