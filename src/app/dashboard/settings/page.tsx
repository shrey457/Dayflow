"use client";

import { useState, useEffect, useRef } from "react";
import { Settings, Image as ImageIcon, CheckCircle2, Building2 } from "lucide-react";

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    name: "",
    logoUrl: "",
    primaryColor: "#6366f1"
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then(res => res.json()),
      fetch("/api/settings").then(res => res.json())
    ]).then(([userData, settingsData]) => {
      setUser(userData.user);
      if (settingsData.settings) {
        setSettings({
          name: settingsData.settings.name || "",
          logoUrl: settingsData.settings.logoUrl || "",
          primaryColor: settingsData.settings.primaryColor || "#6366f1"
        });
      }
      setLoading(false);
    });
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("File size exceeds 2MB limit.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        alert("Settings updated successfully! Refresh the page to see changes globally.");
      } else {
        alert((await res.json()).error);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-500 animate-pulse">Loading Settings...</div>;
  if (user?.role !== "Admin") return <div className="p-12 text-center text-danger">Unauthorized. Admins only.</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-8 flex items-center gap-2">
        <Settings className="text-primary"/> Global Company Settings
      </h1>

      <div className="card animate-in fade-in slide-in-from-bottom-2">
        <form onSubmit={handleSave}>
          <div className="grid md:grid-cols-2 gap-12">
            
            {/* Branding Settings */}
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-6 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <Building2 size={18}/> Company Profile
              </h2>
              
              <div className="input-group mb-6">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Company Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={settings.name} 
                  onChange={e => setSettings({...settings, name: e.target.value})} 
                  placeholder="e.g. Acme Corp" 
                  required 
                />
                <p className="text-xs text-slate-500 mt-2">This name will replace &quot;Dayflow HRMS&quot; across the application.</p>
              </div>

              <div className="input-group mb-6">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Theme Color (Hex)</label>
                <div className="flex gap-4 items-center">
                  <input 
                    type="color" 
                    className="w-12 h-12 rounded cursor-pointer shrink-0" 
                    value={settings.primaryColor} 
                    onChange={e => setSettings({...settings, primaryColor: e.target.value})} 
                  />
                  <input 
                    type="text" 
                    className="input-field font-mono" 
                    value={settings.primaryColor} 
                    onChange={e => setSettings({...settings, primaryColor: e.target.value})} 
                    placeholder="#6366f1"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-2">Currently, this field is stored for future dynamic theming capabilities.</p>
              </div>
            </div>

            {/* Logo Upload */}
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-6 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <ImageIcon size={18}/> Company Logo
              </h2>
              
              <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-[#1a1a1a] mb-6">
                {settings.logoUrl ? (
                  <div className="relative group w-full flex justify-center">
                    <img src={settings.logoUrl} alt="Company Logo" className="max-h-32 object-contain" />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-primary text-sm">Change Logo</button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                      <ImageIcon size={32}/>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">Upload a high-resolution logo (Max 2MB).</p>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="btn bg-slate-200 dark:bg-[#252525] text-slate-800 dark:text-slate-200">Browse Files</button>
                  </div>
                )}
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
              </div>
              
              <div className="flex justify-end mt-12">
                <button type="submit" className="btn btn-primary w-full" disabled={saving}>
                  {saving ? "Saving..." : <span className="flex items-center gap-2"><CheckCircle2 size={18}/> Save Settings</span>}
                </button>
              </div>

            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
