"use client";

import { useState, useEffect } from "react";

export default function AdminAttendancePage() {
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/attendance") // As Admin, we should technically fetch all attendance, but reusing for demo
      .then(res => res.json())
      .then(data => setAttendance(data.attendance || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Organization Attendance</h2>

      <div className="card">
        {loading ? <p className="text-slate-500 animate-pulse">Loading records...</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Date</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Check In</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Check Out</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Status</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {attendance.map((record: any) => (
                  <tr key={record.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 text-slate-700 font-medium">{new Date(record.date).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-slate-600">{record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString() : '-'}</td>
                    <td className="py-3 px-4 text-slate-600">{record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString() : '-'}</td>
                    <td className="py-3 px-4"><span className="badge badge-success">{record.status}</span></td>
                  </tr>
                ))}
                {attendance.length === 0 && (
                  <tr><td colSpan={4} className="py-8 text-center text-slate-500">No attendance records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
