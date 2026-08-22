"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<{name: string, logoUrl?: string} | null>(null);

  useEffect(() => {
    fetch("/api/settings").then(res => res.json()).then(d => setSettings(d.settings));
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
      
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#121212] p-4">
      <div className="card w-full max-w-md p-10 animate-in fade-in slide-in-from-bottom-4 duration-500 !bg-transparent dark:!bg-[#1c1c1c] shadow-2xl">
        
        {settings?.logoUrl ? (
          <div className="flex justify-center mb-8">
            <img src={settings.logoUrl} alt="Logo" className="max-h-16 object-contain" />
          </div>
        ) : (
          <div className="w-full h-12 bg-slate-800 dark:bg-[#252525] rounded-md mb-8 flex items-center justify-center text-white/60 text-sm font-medium tracking-wider">
            {settings?.name || "Dayflow HRMS"}
          </div>
        )}

        {error && (
          <div className="bg-danger/10 text-danger border border-danger/20 p-3 rounded-lg flex items-center gap-2 mb-6 text-sm">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label className="text-sm text-slate-700 dark:text-slate-300">Login Id/Email :-</label>
            <input
              type="text"
              className="input-field"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="text-sm text-slate-700 dark:text-slate-300">Password :-</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary w-full mt-6 py-2.5 rounded-full" disabled={loading}>
            {loading ? "Signing in..." : "SIGN IN"}
          </button>
        </form>
      </div>
    </div>
  );
}
