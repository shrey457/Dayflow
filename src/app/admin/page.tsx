"use client";

import { useEffect, useState } from "react";
import { Users, Clock, Calendar, CheckCircle } from "lucide-react";

export default function AdminDashboard() {
  const [stats, setStats] = useState({ employees: 0, todayAttendance: 0, pendingLeaves: 0 });

  return (
    <div>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Overview</h2>
          <p className="text-slate-500">Organization-wide summary</p>
        </div>
        <button className="btn btn-primary">Download Report</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card flex items-center gap-4">
          <div className="p-4 bg-indigo-100 text-primary rounded-full"><Users size={24} /></div>
          <div><p className="text-slate-500 text-sm font-medium">Total Employees</p><h3 className="text-2xl font-bold text-slate-800">42</h3></div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="p-4 bg-emerald-100 text-emerald-700 rounded-full"><Clock size={24} /></div>
          <div><p className="text-slate-500 text-sm font-medium">Present Today</p><h3 className="text-2xl font-bold text-slate-800">38</h3></div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="p-4 bg-yellow-100 text-yellow-700 rounded-full"><Calendar size={24} /></div>
          <div><p className="text-slate-500 text-sm font-medium">Pending Leaves</p><h3 className="text-2xl font-bold text-slate-800">3</h3></div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="p-4 bg-blue-100 text-blue-700 rounded-full"><CheckCircle size={24} /></div>
          <div><p className="text-slate-500 text-sm font-medium">System Health</p><h3 className="text-2xl font-bold text-slate-800">100%</h3></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-800">Pending Leave Approvals</h3>
            <span className="badge badge-warning">3 Pending</span>
          </div>
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-lg">
                <div>
                  <h4 className="font-bold text-slate-800">John Doe</h4>
                  <p className="text-slate-500 text-sm">Sick Leave (2 Days)</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-primary px-3 py-1 text-sm">Approve</button>
                  <button className="btn btn-secondary px-3 py-1 text-sm text-danger">Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Recent Activity</h3>
          <div className="flex flex-col gap-6">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex justify-center items-center shrink-0"><Clock size={16}/></div>
              <div>
                <p className="text-slate-800 text-sm"><span className="font-bold">Alice Smith</span> checked in.</p>
                <p className="text-slate-500 text-xs mt-1">10 mins ago</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-yellow-100 text-yellow-700 flex justify-center items-center shrink-0"><Calendar size={16}/></div>
              <div>
                <p className="text-slate-800 text-sm"><span className="font-bold">Bob Jones</span> submitted a leave request.</p>
                <p className="text-slate-500 text-xs mt-1">1 hour ago</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
