"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Users, Clock, Calendar, CheckCircle2, Download, Check, X } from "lucide-react";
import type { AttendanceRecord, LeaveRecord, UserProfile } from "@/types/hrms";

export default function AdminDashboard() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const [usersRes, attRes, leavesRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/attendance"),
        fetch("/api/leaves"),
      ]);
      const [usersData, attData, leavesData] = await Promise.all([
        usersRes.ok ? usersRes.json() : { users: [] },
        attRes.ok ? attRes.json() : { attendance: [] },
        leavesRes.ok ? leavesRes.json() : { leaves: [] },
      ]);
      setUsers(usersData.users || []);
      setAttendance(attData.attendance || []);
      setLeaves(leavesData.leaves || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const pendingLeaves = leaves.filter((l) => l.status === "Pending");

  const handleLeaveAction = async (id: string, status: "Approved" | "Rejected") => {
    setActionId(id);
    try {
      const res = await fetch(`/api/leaves/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          adminComments: status === "Approved" ? "Approved by Admin" : "Rejected by Admin",
        }),
      });
      if (res.ok) {
        await loadOverview();
      }
    } finally {
      setActionId(null);
    }
  };

  const handleDownloadReport = () => {
    const rows = [
      ["Employee ID", "Name", "Email", "Role", "Department"],
      ...users.map((u) => [u.employeeId, u.name, u.email, u.role, u.department || ""]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dayflow-report-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Admin Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
            Organization-wide headcount, attendance, and pending approvals.
          </p>
        </div>
        <button type="button" onClick={handleDownloadReport} className="btn btn-secondary shrink-0">
          <Download size={15} /> Export Directory CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Users size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Total Employees
            </p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : users.length}
            </p>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Present Today
            </p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : attendance.length}
            </p>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Calendar size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Pending Leaves
            </p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : pendingLeaves.length}
            </p>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 flex items-center justify-center">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Total Requests
            </p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : leaves.length}
            </p>
          </div>
        </div>
      </div>

      {/* Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
              Pending Leave Approvals
            </h2>
            <span className="badge badge-warning">{pendingLeaves.length} Pending</span>
          </div>
          <div className="space-y-3">
            {pendingLeaves.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-zinc-400 py-6 text-center">
                All caught up. No pending requests.
              </p>
            ) : (
              pendingLeaves.slice(0, 5).map((leave) => (
                <div
                  key={leave.id}
                  className="flex justify-between items-center gap-4 p-3.5 bg-slate-50/80 dark:bg-zinc-900/60 border border-slate-200/70 dark:border-zinc-800/70 rounded-xl"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-slate-900 dark:text-zinc-100 truncate">
                      {leave.user?.name || "Employee"}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      {leave.type} Leave ·{" "}
                      {new Date(leave.startDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      })}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={actionId === leave.id}
                      onClick={() => handleLeaveAction(leave.id, "Rejected")}
                      className="btn btn-secondary h-7 px-2.5 text-xs text-rose-600 dark:text-rose-400"
                    >
                      <X size={13} /> Reject
                    </button>
                    <button
                      type="button"
                      disabled={actionId === leave.id}
                      onClick={() => handleLeaveAction(leave.id, "Approved")}
                      className="btn btn-primary h-7 px-2.5 text-xs"
                    >
                      <Check size={13} /> Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
              Recent Activity
            </h2>
            <Link
              href="/admin/attendance"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View Attendance
            </Link>
          </div>
          <div className="space-y-4">
            {attendance.slice(0, 3).map((rec) => (
              <div key={rec.id} className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex justify-center items-center shrink-0">
                  <Clock size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-800 dark:text-zinc-200 truncate">
                    <span className="font-medium">{rec.user?.name || "Employee"}</span> clocked in
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                    {rec.checkInTime
                      ? new Date(rec.checkInTime).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Today"}
                  </p>
                </div>
              </div>
            ))}
            {leaves.slice(0, 3).map((leave) => (
              <div key={leave.id} className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex justify-center items-center shrink-0">
                  <Calendar size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-800 dark:text-zinc-200 truncate">
                    <span className="font-medium">{leave.user?.name || "Employee"}</span>{" "}
                    requested {leave.type} leave
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">{leave.status}</p>
                </div>
              </div>
            ))}
            {attendance.length === 0 && leaves.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-zinc-400 py-6 text-center">
                No recent activity yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
