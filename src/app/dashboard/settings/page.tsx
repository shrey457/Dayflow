"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Image as ImageIcon, CheckCircle2, Building2, Trash2 } from "lucide-react";
import type { UserProfile } from "@/types/hrms";

const colorPresets = ["#4f46e5", "#0f172a", "#059669", "#0284c7", "#7c3aed", "#e11d48"];

export default function SettingsPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [settings, setSettings] = useState({
    name: "",
    logoUrl: "",
    primaryColor: "#4f46e5",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((res) => (res.ok ? res.json() : { user: null })),
      fetch("/api/settings").then((res) => (res.ok ? res.json() : { settings: null })),
    ])
      .then(([userData, settingsData]) => {
        setUser(userData.user);
        if (settingsData.settings) {
          setSettings({
            name: settingsData.settings.name || "",
            logoUrl: settingsData.settings.logoUrl || "",
            primaryColor: settingsData.settings.primaryColor || "#4f46e5",
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setStatusMsg({ type: "error", text: "File size exceeds 2MB limit." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings((prev) => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setStatusMsg({
          type: "success",
          text: "Workspace settings saved. Reload to update branding in the top bar.",
        });
      } else {
        const data = await res.json();
        setStatusMsg({ type: "error", text: data.error || "Failed to save settings." });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading settings...</div>;
  }
  if (user?.role !== "Admin") {
    return <div className="py-12 text-center text-sm text-rose-500">Unauthorized. Admins only.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
          Customize your organization name, brand accent color, and logo.
        </p>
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

      <form onSubmit={handleSave} className="card space-y-6">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
              <Building2 size={16} className="text-slate-400" /> Organization Identity
            </div>

            <div className="input-group">
              <label className="input-label">Company Name</label>
              <input
                type="text"
                className="input-field"
                value={settings.name}
                onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                placeholder="e.g. Acme Corp"
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Brand Color</label>
              <div className="flex items-center gap-2 mb-2">
                {colorPresets.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSettings({ ...settings, primaryColor: c })}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      settings.primaryColor === c
                        ? "border-slate-900 dark:border-white scale-110"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
              <div className="flex gap-2.5 items-center">
                <input
                  type="color"
                  className="w-10 h-10 rounded-lg border border-slate-200 dark:border-zinc-800 cursor-pointer shrink-0 bg-transparent"
                  value={settings.primaryColor}
                  onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                />
                <input
                  type="text"
                  className="input-field font-mono text-xs"
                  value={settings.primaryColor}
                  onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                  placeholder="#4f46e5"
                />
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-zinc-100 pb-3 border-b border-slate-100 dark:border-zinc-800">
              <ImageIcon size={16} className="text-slate-400" /> Company Logo
            </div>

            <div className="flex flex-col items-center justify-center p-6 border border-dashed border-slate-300 dark:border-zinc-700 rounded-xl bg-slate-50/70 dark:bg-zinc-900/50 min-h-[180px]">
              {settings.logoUrl ? (
                <div className="flex flex-col items-center gap-4">
                  <Image
                    src={settings.logoUrl}
                    alt="Company Logo"
                    width={200}
                    height={80}
                    unoptimized
                    className="max-h-20 w-auto object-contain rounded"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn btn-secondary h-8 text-xs"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettings((prev) => ({ ...prev, logoUrl: "" }))}
                      className="btn btn-ghost h-8 text-xs text-rose-600 dark:text-rose-400"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                    <ImageIcon size={20} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    PNG, SVG, or JPG up to 2MB
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-secondary h-8 text-xs"
                  >
                    Upload Logo
                  </button>
                </div>
              )}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-zinc-800">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <CheckCircle2 size={15} /> {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
