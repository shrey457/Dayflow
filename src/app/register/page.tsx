"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";

export default function UserCreationPage() {
  const router = useRouter();
  
  // Auto-generate password on mount
  const [formData, setFormData] = useState({
    companyName: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  useEffect(() => {
    // Generate secure temp password
    const generatePassword = () => {
      const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
      return Array.from({length: 12}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    };
    const p = generatePassword();
    setFormData(prev => ({ ...prev, password: p, confirmPassword: p }));
  }, []);
  
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [settings, setSettings] = useState<{name: string, logoUrl?: string} | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/settings").then(res => res.json()).then(d => setSettings(d.settings));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const generateEmployeeId = () => {
    const company = formData.companyName.trim().toUpperCase().substring(0, 2) || "XX";
    const names = formData.name.trim().toUpperCase().split(" ");
    let nameInitials = "XX";
    if (names.length >= 2) {
      nameInitials = names[0].substring(0, 2) + names[names.length - 1].substring(0, 2);
    } else if (names[0].length >= 4) {
      nameInitials = names[0].substring(0, 4);
    }
    const year = new Date().getFullYear();
    const serial = Math.floor(Math.random() * 9000 + 1000); // Mock serial
    return `${company}${nameInitials}${year}${serial}`;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    
    setLoading(true);
    setError("");

    const generatedId = generateEmployeeId();

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          employeeId: generatedId,
          role: "Employee"
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");

      alert(`User Created Successfully!\nEmployee ID: ${generatedId}\nPassword: ${formData.password}\nPlease share these credentials with the employee securely.`);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#121212] p-4">
      <div className="card w-full max-w-xl p-8 lg:p-10 !bg-transparent dark:!bg-[#1c1c1c] shadow-2xl relative">
        <div className="absolute top-4 right-6">
          <p className="text-xs text-slate-400 font-bold tracking-widest uppercase">Admin Use Only</p>
        </div>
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

        <form onSubmit={handleRegister}>
          <div className="grid grid-cols-[120px_1fr] items-center gap-4 mb-4">
            <label className="text-sm text-slate-700 dark:text-slate-300">Company Name :-</label>
            <div className="flex gap-2 items-center">
              <input id="companyName" type="text" className="input-field" value={formData.companyName} onChange={handleChange} required />
              
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                ref={fileInputRef} 
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              />
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                className={`p-2 text-white rounded-md shrink-0 transition-colors ${logoFile ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-blue-500 hover:bg-blue-600'}`}
                title={logoFile ? logoFile.name : "Upload Logo"}
              >
                {logoFile ? <CheckCircle2 size={18}/> : <Upload size={18}/>}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-[120px_1fr] items-center gap-4 mb-4">
            <label className="text-sm text-slate-700 dark:text-slate-300">Name :-</label>
            <input id="name" type="text" className="input-field" value={formData.name} onChange={handleChange} required />
          </div>

          <div className="grid grid-cols-[120px_1fr] items-center gap-4 mb-4">
            <label className="text-sm text-slate-700 dark:text-slate-300">Email :-</label>
            <input id="email" type="email" className="input-field" value={formData.email} onChange={handleChange} required />
          </div>

          <div className="grid grid-cols-[120px_1fr] items-center gap-4 mb-4">
            <label className="text-sm text-slate-700 dark:text-slate-300">Phone :-</label>
            <input id="phone" type="text" className="input-field" value={formData.phone} onChange={handleChange} />
          </div>

          <div className="grid grid-cols-[120px_1fr] items-center gap-4 mb-4">
            <label className="text-sm text-slate-700 dark:text-slate-300">Password :-</label>
            <div className="relative">
              <input id="password" type={showPwd ? "text" : "password"} className="input-field pr-10 font-mono text-xs tracking-wider" value={formData.password} onChange={handleChange} required />
              <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">{showPwd ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
            </div>
          </div>

          <div className="grid grid-cols-[120px_1fr] items-center gap-4 mb-8">
            <label className="text-sm text-slate-700 dark:text-slate-300">Confirm Password :-</label>
            <div className="relative">
              <input id="confirmPassword" type={showPwd ? "text" : "password"} className="input-field pr-10 font-mono text-xs tracking-wider" value={formData.confirmPassword} onChange={handleChange} required />
              <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">{showPwd ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
            </div>
          </div>

          <div className="flex justify-center">
            <button type="submit" className="btn btn-primary w-full max-w-sm py-2.5 rounded-full" disabled={loading}>
              {loading ? "Creating User..." : "Sign Up"}
            </button>
          </div>
          <div className="mt-6 p-4 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/50 dark:bg-[#111] text-xs text-slate-500 dark:text-slate-400">
            <strong>Note:</strong> Auto-generated password should be copied and shared with the new employee. Their ID will be generated upon submission.
          </div>
        </form>
      </div>
    </div>
  );
}
