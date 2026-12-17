"use client";

import { useState, useEffect } from "react";
import type { AttendanceRecord } from "@/types/hrms";

export default function AdminAttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/attendance")
      .then((res) => (res.ok ? res.json() : { attendance: [] }))
      .then((data) => setAttendance(data.attendance || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          Today&apos;s Attendance
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
          Live summary of all employees who clocked in today.
        </p>
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading records...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400 font-medium uppercase tracking-wider">
                  <th className="py-3 px-6">Employee</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Check In</th>
                  <th className="py-3 px-4">Check Out</th>
                  <th className="py-3 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                {attendance.map((record) => (
                  <tr
                    key={record.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900 dark:text-zinc-100">
                        {record.user?.name || "Employee"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                        {record.user?.employeeId}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-zinc-300 tabular-nums">
                      {new Date(record.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-400 tabular-nums">
                      {record.checkInTime
                        ? new Date(record.checkInTime).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "-"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-400 tabular-nums">
                      {record.checkOutTime
                        ? new Date(record.checkOutTime).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "-"}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <span className="badge badge-success">{record.status}</span>
                    </td>
                  </tr>
                ))}
                {attendance.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No attendance records found for today.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
