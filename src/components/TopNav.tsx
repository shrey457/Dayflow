"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Sun, Moon, User, LogOut } from "lucide-react";

export default function TopNav({ user }: { user: any }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [systrayOpen, setSystrayOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Attendance state
  const [attendanceStatus, setAttendanceStatus] = useState<"None" | "CheckedIn" | "CheckedOut">("None");
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState(false);

  // Global Settings state
  const [settings, setSettings] = useState<{name: string, logoUrl?: string} | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setMounted(true);
    fetch("/api/settings").then(res => res.json()).then(d => setSettings(d.settings));
    
    // Fetch today's attendance status
    fetch("/api/attendance/today")
      .then(res => res.json())
      .then(data => {
        if (data.attendance) {
          if (data.attendance.checkOutTime) {
            setAttendanceStatus("CheckedOut");
            setCheckOutTime(new Date(data.attendance.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          } else if (data.attendance.checkInTime) {
            setAttendanceStatus("CheckedIn");
            setCheckInTime(new Date(data.attendance.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          }
        }
      });
  }, []);

  const navLinks = [
    ...(user?.role === "Admin" ? [{ href: "/dashboard", label: "Employees" }] : []),
    { href: "/dashboard/attendance", label: "Attendance" },
    { href: "/dashboard/leaves", label: "Time Off" },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleCheckIn = async () => {
    setLoadingAction(true);
    try {
      const res = await fetch("/api/attendance/check-in", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.attendance) {
        setAttendanceStatus("CheckedIn");
        setCheckInTime(new Date(data.attendance.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    } finally {
      setLoadingAction(false);
    }
  };

  const handleCheckOut = async () => {
    setLoadingAction(true);
    try {
      const res = await fetch("/api/attendance/check-out", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.attendance) {
        setAttendanceStatus("CheckedOut");
        setCheckOutTime(new Date(data.attendance.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <div className="w-full h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#121212]/80 backdrop-blur-md sticky top-0 z-50 flex items-center justify-between px-6">
      
      {/* Left side */}
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-3">
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" className="h-8 w-auto object-contain" />
          ) : (
            <div className="w-8 h-8 bg-primary text-white rounded flex items-center justify-center font-bold">
              {settings?.name?.charAt(0) || "D"}
            </div>
          )}
          <span className="font-bold tracking-tight text-slate-800 dark:text-slate-100 hidden sm:block">
            {settings?.name || "Dayflow"}
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map(link => (
            <Link 
              key={link.href} 
              href={link.href}
              className={`text-sm font-medium transition-colors hover:text-primary ${pathname === link.href ? "text-primary" : "text-slate-500 dark:text-slate-400"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-6">
        {mounted && (
          <button 
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")} 
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        )}

        {/* Global Status Dot & Systray */}
        <div className="relative">
          <button 
            onClick={() => setSystrayOpen(!systrayOpen)}
            className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform shadow-md ring-2 ring-white dark:ring-[#121212] ${
              attendanceStatus === "CheckedIn" ? 'bg-green-500 shadow-green-500/50' : 
              attendanceStatus === "CheckedOut" ? 'bg-blue-500 shadow-blue-500/50' : 
              'bg-red-500 shadow-red-500/50'
            }`}
          />
          {systrayOpen && (
            <div className="absolute top-8 right-0 w-56 card p-4 shadow-xl z-50 animate-in slide-in-from-top-2 !border-slate-200 dark:!border-[#333]">
              <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-wider">Attendance Status</h4>
              
              {attendanceStatus === "None" && (
                <>
                  <p className="text-xs text-slate-500 mb-3">You haven't checked in today.</p>
                  <button onClick={handleCheckIn} disabled={loadingAction} className="w-full text-left p-2 rounded bg-slate-100 dark:bg-slate-800 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50">
                    {loadingAction ? "..." : "Check In \u2192"}
                  </button>
                </>
              )}

              {attendanceStatus === "CheckedIn" && (
                <>
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-500"/> Checked In
                  </div>
                  <p className="text-xs text-slate-500 mb-4">Since {checkInTime}</p>
                  <button onClick={handleCheckOut} disabled={loadingAction} className="w-full text-left p-2 rounded bg-slate-100 dark:bg-slate-800 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50">
                    {loadingAction ? "..." : "Check Out \u2192"}
                  </button>
                </>
              )}

              {attendanceStatus === "CheckedOut" && (
                <>
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500"/> Shift Complete
                  </div>
                  <p className="text-xs text-slate-500 mb-1">In: {checkInTime}</p>
                  <p className="text-xs text-slate-500 mb-2">Out: {checkOutTime}</p>
                  <div className="w-full text-center p-2 rounded bg-slate-100 dark:bg-slate-800 text-xs text-slate-500">
                    See you tomorrow!
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Avatar & Dropdown */}
        <div className="relative">
          <button 
            onClick={() => setAvatarOpen(!avatarOpen)}
            className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm shadow-md cursor-pointer ring-2 ring-transparent hover:ring-primary/50 transition-all"
          >
            {user?.name?.charAt(0) || <User size={16}/>}
          </button>
          
          {avatarOpen && (
            <div className="absolute top-12 right-0 w-40 card p-2 shadow-xl z-50 animate-in slide-in-from-top-2 !border-slate-200 dark:!border-[#333]">
              <Link href="/dashboard/profile" className="flex items-center gap-2 w-full p-2 text-sm font-medium rounded hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-200">
                <User size={16} /> My Profile
              </Link>
              {user?.role === "Admin" && (
                <Link href="/dashboard/settings" className="flex items-center gap-2 w-full p-2 text-sm font-medium rounded hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-200">
                  <Sun size={16} /> Global Settings
                </Link>
              )}
              <button onClick={handleLogout} className="flex items-center gap-2 w-full p-2 text-sm font-medium rounded hover:bg-slate-50 dark:hover:bg-slate-800 text-red-500 hover:text-red-600 transition-colors text-left mt-1">
                <LogOut size={16} /> Log Out
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
