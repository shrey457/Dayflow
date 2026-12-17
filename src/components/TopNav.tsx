"use client";

import { useState, useEffect, useRef, useSyncExternalStore, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Sun,
  Moon,
  User,
  LogOut,
  Settings,
  Clock,
  CheckCircle2,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import type { CompanySettingsData, UserProfile } from "@/types/hrms";

const emptySubscribe = () => () => {};

export default function TopNav({ user }: { user: UserProfile }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [systrayOpen, setSystrayOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const systrayRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);

  const [attendanceStatus, setAttendanceStatus] = useState<"None" | "CheckedIn" | "CheckedOut">(
    "None"
  );
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [settings, setSettings] = useState<CompanySettingsData | null>(null);

  const loadTodayAttendance = useCallback(() => {
    fetch("/api/attendance/today")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.attendance) {
          setAttendanceStatus("None");
          setCheckInTime(null);
          setCheckOutTime(null);
          return;
        }
        if (data.attendance.checkOutTime) {
          setAttendanceStatus("CheckedOut");
          if (data.attendance.checkInTime) {
            setCheckInTime(
              new Date(data.attendance.checkInTime).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            );
          }
          setCheckOutTime(
            new Date(data.attendance.checkOutTime).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
        } else if (data.attendance.checkInTime) {
          setAttendanceStatus("CheckedIn");
          setCheckInTime(
            new Date(data.attendance.checkInTime).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d?.settings) setSettings(d.settings);
      })
      .catch(() => {});

    loadTodayAttendance();

    const onUpdated = () => loadTodayAttendance();
    window.addEventListener("attendance-updated", onUpdated);
    return () => {
      active = false;
      window.removeEventListener("attendance-updated", onUpdated);
    };
  }, [loadTodayAttendance]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (systrayRef.current && !systrayRef.current.contains(target)) {
        setSystrayOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(target)) {
        setAvatarOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navLinks =
    user?.role === "Admin"
      ? [
          { href: "/admin", label: "Overview", matchPrefix: "/admin" },
          { href: "/dashboard", label: "People", matchExact: true },
          { href: "/dashboard/attendance", label: "Attendance" },
          { href: "/dashboard/leaves", label: "Time Off" },
          { href: "/dashboard/settings", label: "Settings" },
        ]
      : [
          { href: "/dashboard/attendance", label: "Attendance" },
          { href: "/dashboard/leaves", label: "Time Off" },
          { href: "/dashboard/profile", label: "My Profile", matchPrefix: "/dashboard/profile" },
        ];

  const isLinkActive = (link: {
    href: string;
    matchPrefix?: string;
    matchExact?: boolean;
  }) => {
    if (link.matchExact) return pathname === link.href;
    if (link.matchPrefix) return pathname.startsWith(link.matchPrefix);
    return pathname === link.href;
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleCheckIn = async () => {
    setLoadingAction(true);
    setActionError(null);
    try {
      const res = await fetch("/api/attendance/check-in", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.attendance) {
        setAttendanceStatus("CheckedIn");
        setCheckInTime(
          new Date(data.attendance.checkInTime).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
        window.dispatchEvent(new Event("attendance-updated"));
      } else {
        setActionError(data.error || "Check-in failed");
      }
    } catch {
      setActionError("Network error");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleCheckOut = async () => {
    setLoadingAction(true);
    setActionError(null);
    try {
      const res = await fetch("/api/attendance/check-out", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.attendance) {
        setAttendanceStatus("CheckedOut");
        setCheckOutTime(
          new Date(data.attendance.checkOutTime).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
        window.dispatchEvent(new Event("attendance-updated"));
      } else {
        setActionError(data.error || "Check-out failed");
      }
    } catch {
      setActionError("Network error");
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <header className="w-full border-b border-slate-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-[#0d0d0f]/90 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Brand + Desktop Nav */}
        <div className="flex items-center gap-6">
          <Link
            href={user?.role === "Admin" ? "/dashboard" : "/dashboard/attendance"}
            className="flex items-center gap-2.5 shrink-0"
          >
            {settings?.logoUrl ? (
              <Image
                src={settings.logoUrl}
                alt="Logo"
                width={120}
                height={32}
                unoptimized
                className="h-8 w-auto object-contain rounded"
              />
            ) : (
              <div className="w-8 h-8 bg-indigo-600 text-white rounded-lg flex items-center justify-center font-semibold text-sm shadow-xs">
                {settings?.name?.charAt(0) || "D"}
              </div>
            )}
            <span className="font-semibold tracking-tight text-slate-900 dark:text-zinc-100 hidden sm:inline">
              {settings?.name || "Dayflow"}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = isLinkActive(link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-900"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Clock-in Pill, Theme, User Menu */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Clock In / Out Pill */}
          <div className="relative" ref={systrayRef}>
            <button
              type="button"
              onClick={() => {
                setSystrayOpen((prev) => !prev);
                setAvatarOpen(false);
              }}
              className={`inline-flex items-center gap-2 h-8 px-3 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                attendanceStatus === "CheckedIn"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400"
                  : attendanceStatus === "CheckedOut"
                  ? "bg-slate-100 border-slate-200 text-slate-700 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300"
                  : "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-300"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  attendanceStatus === "CheckedIn"
                    ? "bg-emerald-500"
                    : attendanceStatus === "CheckedOut"
                    ? "bg-indigo-500"
                    : "bg-amber-500"
                }`}
              />
              <span className="hidden sm:inline">
                {attendanceStatus === "CheckedIn"
                  ? `Clocked in · ${checkInTime}`
                  : attendanceStatus === "CheckedOut"
                  ? "Shift done"
                  : "Clock in"}
              </span>
              <span className="sm:hidden">
                {attendanceStatus === "CheckedIn"
                  ? "In"
                  : attendanceStatus === "CheckedOut"
                  ? "Done"
                  : "Clock In"}
              </span>
            </button>

            {systrayOpen && (
              <div className="absolute top-11 right-0 w-64 bg-white dark:bg-[#141417] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-lg z-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                    Today&apos;s Shift
                  </span>
                  <Clock size={14} className="text-slate-400" />
                </div>

                {actionError && <p className="text-xs text-rose-500 mb-2">{actionError}</p>}

                {attendanceStatus === "None" && (
                  <>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 mb-3">
                      You haven&apos;t clocked in yet today.
                    </p>
                    <button
                      type="button"
                      onClick={handleCheckIn}
                      disabled={loadingAction}
                      className="btn btn-primary w-full"
                    >
                      {loadingAction ? "Clocking in..." : "Clock In Now"}
                    </button>
                  </>
                )}

                {attendanceStatus === "CheckedIn" && (
                  <>
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-zinc-100 mb-1">
                      <CheckCircle2 size={16} className="text-emerald-500" /> Currently Clocked In
                    </div>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4 tabular-nums">
                      Started at {checkInTime}
                    </p>
                    <button
                      type="button"
                      onClick={handleCheckOut}
                      disabled={loadingAction}
                      className="btn btn-secondary w-full"
                    >
                      {loadingAction ? "Clocking out..." : "Clock Out"}
                    </button>
                  </>
                )}

                {attendanceStatus === "CheckedOut" && (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-zinc-100">
                      <CheckCircle2 size={16} className="text-indigo-500" /> Shift Completed
                    </div>
                    <div className="bg-slate-50 dark:bg-zinc-900 rounded-lg p-2.5 space-y-1 tabular-nums text-slate-600 dark:text-zinc-400">
                      {checkInTime && (
                        <div className="flex justify-between">
                          <span>Clock in</span>
                          <span className="font-medium text-slate-900 dark:text-zinc-200">
                            {checkInTime}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Clock out</span>
                        <span className="font-medium text-slate-900 dark:text-zinc-200">
                          {checkOutTime}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          )}

          {/* User Dropdown */}
          <div className="relative" ref={avatarRef}>
            <button
              type="button"
              onClick={() => {
                setAvatarOpen((prev) => !prev);
                setSystrayOpen(false);
              }}
              aria-label="User menu"
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center font-semibold text-xs">
                {user?.name?.charAt(0).toUpperCase() || <User size={14} />}
              </div>
              <span className="hidden lg:inline text-sm font-medium text-slate-700 dark:text-zinc-200 max-w-[120px] truncate">
                {user?.name}
              </span>
              <ChevronDown size={14} className="text-slate-400 hidden lg:inline" />
            </button>

            {avatarOpen && (
              <div className="absolute top-11 right-0 w-56 bg-white dark:bg-[#141417] border border-slate-200 dark:border-zinc-800 rounded-xl p-1.5 shadow-lg z-50">
                <div className="px-3 py-2 border-b border-slate-100 dark:border-zinc-800 mb-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {user?.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                    {user?.employeeId} · {user?.role}
                  </p>
                </div>
                <Link
                  href="/dashboard/profile"
                  onClick={() => setAvatarOpen(false)}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800/70 transition-colors text-slate-700 dark:text-zinc-200"
                >
                  <User size={15} className="text-slate-400" /> My Profile
                </Link>
                {user?.role === "Admin" && (
                  <Link
                    href="/dashboard/settings"
                    onClick={() => setAvatarOpen(false)}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-sm rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800/70 transition-colors text-slate-700 dark:text-zinc-200"
                  >
                    <Settings size={15} className="text-slate-400" /> Company Settings
                  </Link>
                )}
                <div className="my-1 border-t border-slate-100 dark:border-zinc-800" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 transition-colors text-left cursor-pointer"
                >
                  <LogOut size={15} /> Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav className="md:hidden border-t border-slate-200 dark:border-zinc-800 px-4 py-3 flex flex-col gap-1 bg-white dark:bg-[#0d0d0f]">
          {navLinks.map((link) => {
            const active = isLinkActive(link);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2 rounded-lg text-sm font-medium ${
                  active
                    ? "bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100"
                    : "text-slate-600 dark:text-zinc-400"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
