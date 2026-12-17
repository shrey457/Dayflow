"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  LogIn,
  LogOut,
  Briefcase,
} from "lucide-react";
import type { AttendanceRecord, AttendanceSummary, UserProfile } from "@/types/hrms";

function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export default function AttendancePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [todayAtt, setTodayAtt] = useState<AttendanceRecord | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState(() => formatLocalDate(new Date()));
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      });
  }, []);

  const fetchTodayStatus = useCallback(async () => {
    const res = await fetch("/api/attendance/today");
    if (res.ok) {
      const d = await res.json();
      setTodayAtt(d.attendance || null);
    }
  }, []);

  const fetchAttendance = useCallback(
    async (currentUser: UserProfile, date: string, month: string) => {
      const url =
        currentUser.role === "Admin"
          ? `/api/attendance?date=${date}`
          : `/api/attendance?month=${month}`;
      try {
        const res = await fetch(url);
        if (res.ok) {
          const d = await res.json();
          setData(d.attendance || []);
          if (d.summary) setSummary(d.summary);
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!user) return;
    let active = true;

    const url =
      user.role === "Admin"
        ? `/api/attendance?date=${selectedDate}`
        : `/api/attendance?month=${selectedMonth}`;

    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setData(d.attendance || []);
        if (d.summary) setSummary(d.summary);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    fetch("/api/attendance/today")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d) setTodayAtt(d.attendance || null);
      });

    return () => {
      active = false;
    };
  }, [user, selectedDate, selectedMonth]);

  useEffect(() => {
    if (!user) return;
    const onUpdated = () => {
      void fetchAttendance(user, selectedDate, selectedMonth);
      void fetchTodayStatus();
    };
    window.addEventListener("attendance-updated", onUpdated);
    return () => window.removeEventListener("attendance-updated", onUpdated);
  }, [user, selectedDate, selectedMonth, fetchAttendance, fetchTodayStatus]);

  const handleClockAction = async (type: "in" | "out") => {
    setActionBusy(true);
    setActionMsg(null);
    try {
      const res = await fetch(`/api/attendance/check-${type}`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) {
        setActionMsg(body.error || "Action failed");
      } else {
        window.dispatchEvent(new Event("attendance-updated"));
      }
    } finally {
      setActionBusy(false);
    }
  };

  const filteredData = data.filter((record) => {
    if (user?.role !== "Admin") return true;
    if (!searchQuery) return true;
    const nameMatch = record.user?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    const idMatch = record.user?.employeeId?.toLowerCase().includes(searchQuery.toLowerCase());
    return nameMatch || idMatch;
  });

  const changeDate = (days: number) => {
    const d = parseLocalDate(selectedDate);
    d.setDate(d.getDate() + days);
    setLoading(true);
    setSelectedDate(formatLocalDate(d));
  };

  const changeMonth = (months: number) => {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + months, 1);
    setLoading(true);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const calculateHours = (checkIn: string | null, checkOut: string | null) => {
    if (!checkIn || !checkOut) return { work: "-", extra: "-" };
    const inTime = new Date(checkIn).getTime();
    const outTime = new Date(checkOut).getTime();
    const diffHours = Math.max(0, (outTime - inTime) / (1000 * 60 * 60));

    const workHours = Math.min(diffHours, 8);
    const extraHours = Math.max(0, diffHours - 8);

    return {
      work: `${workHours.toFixed(1)}h`,
      extra: extraHours > 0 ? `+${extraHours.toFixed(1)}h` : "0h",
    };
  };

  if (!user) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">Loading attendance...</div>
    );
  }

  const [monthYear, monthNum] = selectedMonth.split("-").map(Number);
  const displayMonthDate = new Date(monthYear, (monthNum || 1) - 1, 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Attendance
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
            {user.role === "Admin"
              ? "Review daily team check-ins, active shifts, and hours logged."
              : "Track your daily shifts, working hours, and payable days."}
          </p>
        </div>

        {/* Today Shift Quick Card for Employees */}
        {user.role !== "Admin" && (
          <div className="card p-3 px-4 flex items-center gap-4">
            <div className="text-xs">
              <p className="text-slate-500 dark:text-zinc-400">Today&apos;s Status</p>
              <p className="font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                {todayAtt?.checkOutTime
                  ? `Completed (${new Date(todayAtt.checkInTime!).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })} - ${new Date(todayAtt.checkOutTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })})`
                  : todayAtt?.checkInTime
                  ? `Clocked in at ${new Date(todayAtt.checkInTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : "Not clocked in yet"}
              </p>
              {actionMsg && <p className="text-rose-500 mt-0.5">{actionMsg}</p>}
            </div>

            {!todayAtt && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleClockAction("in")}
                className="btn btn-primary"
              >
                <LogIn size={15} /> {actionBusy ? "Clocking in..." : "Clock In"}
              </button>
            )}
            {todayAtt && !todayAtt.checkOutTime && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleClockAction("out")}
                className="btn btn-secondary"
              >
                <LogOut size={15} /> {actionBusy ? "Clocking out..." : "Clock Out"}
              </button>
            )}
            {todayAtt?.checkOutTime && (
              <span className="badge badge-success">
                <CheckCircle2 size={13} /> Done
              </span>
            )}
          </div>
        )}
      </div>

      {user.role === "Admin" ? (
        <div className="space-y-4">
          {/* Admin Controls */}
          <div className="card p-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => changeDate(-1)}
                className="btn btn-secondary px-2.5 h-9"
                aria-label="Previous day"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="flex items-center gap-2 px-3 h-9 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-sm font-medium text-slate-700 dark:text-zinc-200">
                <CalendarIcon size={15} className="text-indigo-600 dark:text-indigo-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setLoading(true);
                      setSelectedDate(e.target.value);
                    }
                  }}
                  className="bg-transparent outline-none cursor-pointer"
                />
              </div>
              <button
                type="button"
                onClick={() => changeDate(1)}
                className="btn btn-secondary px-2.5 h-9"
                aria-label="Next day"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setSelectedDate(formatLocalDate(new Date()));
                }}
                className="btn btn-ghost text-xs h-9"
              >
                Today
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pl-9 h-9"
                placeholder="Search employee..."
              />
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="px-6 py-3.5 bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200/80 dark:border-zinc-800/80 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                {parseLocalDate(selectedDate).toLocaleDateString("en-US", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                {filteredData.length} record{filteredData.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400 font-medium uppercase tracking-wider">
                    <th className="py-3 px-6">Employee</th>
                    <th className="py-3 px-4">Check In</th>
                    <th className="py-3 px-4">Check Out</th>
                    <th className="py-3 px-4">Work Hours</th>
                    <th className="py-3 px-6 text-right">Overtime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        Loading records...
                      </td>
                    </tr>
                  ) : filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        No attendance records found for this date.
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((record) => {
                      const hours = calculateHours(record.checkInTime, record.checkOutTime);
                      return (
                        <tr
                          key={record.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                        >
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 flex items-center justify-center font-semibold text-xs shrink-0">
                                {record.user?.name?.charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium text-slate-900 dark:text-zinc-100">
                                  {record.user?.name}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                                  {record.user?.employeeId}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-slate-700 dark:text-zinc-300">
                            {record.checkInTime
                              ? new Date(record.checkInTime).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "-"}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-slate-700 dark:text-zinc-300">
                            {record.checkOutTime ? (
                              new Date(record.checkOutTime).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            ) : (
                              <span className="badge badge-success">Active shift</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums font-medium text-slate-700 dark:text-zinc-300">
                            {hours.work}
                          </td>
                          <td className="py-3.5 px-6 text-right tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
                            {hours.extra}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Employee KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Days Present
                </p>
                <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {summary?.daysPresent || 0}
                </p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <CalendarIcon size={18} />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Approved Leaves
                </p>
                <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {summary?.leavesCount || 0}
                </p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 flex items-center justify-center">
                <Briefcase size={18} />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Working Days
                </p>
                <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {summary?.totalWorkingDays || 0}
                </p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3.5 border-indigo-200/80 dark:border-indigo-500/20">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Clock size={18} />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Payable Days
                </p>
                <p className="text-xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {summary?.payableDays || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Month Filter + Table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200/80 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                {displayMonthDate.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="btn btn-secondary px-2.5 h-8"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={15} />
                </button>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => {
                    if (e.target.value) {
                      setLoading(true);
                      setSelectedMonth(e.target.value);
                    }
                  }}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-medium text-slate-700 dark:text-zinc-200 outline-none cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="btn btn-secondary px-2.5 h-8"
                  aria-label="Next month"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400 font-medium uppercase tracking-wider">
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-4">Check In</th>
                    <th className="py-3 px-4">Check Out</th>
                    <th className="py-3 px-4">Work Hours</th>
                    <th className="py-3 px-6 text-right">Overtime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        Loading records...
                      </td>
                    </tr>
                  ) : data.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        No attendance records found for this month.
                      </td>
                    </tr>
                  ) : (
                    data.map((record) => {
                      const hours = calculateHours(record.checkInTime, record.checkOutTime);
                      return (
                        <tr
                          key={record.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                        >
                          <td className="py-3.5 px-6 font-medium text-slate-800 dark:text-zinc-200">
                            {new Date(record.date).toLocaleDateString([], {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              timeZone: "UTC",
                            })}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-slate-700 dark:text-zinc-300">
                            {record.checkInTime
                              ? new Date(record.checkInTime).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "-"}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-slate-700 dark:text-zinc-300">
                            {record.checkOutTime ? (
                              new Date(record.checkOutTime).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            ) : (
                              <span className="badge badge-success">Active shift</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums font-medium text-slate-700 dark:text-zinc-300">
                            {hours.work}
                          </td>
                          <td className="py-3.5 px-6 text-right tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
                            {hours.extra}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
