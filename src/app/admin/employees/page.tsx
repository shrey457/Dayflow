"use client";

import { useState, useEffect } from "react";
import { Users, Search, Edit } from "lucide-react";

export default function EmployeesPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/users")
      .then(res => res.json())
      .then(data => setUsers(data.users || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Employee Directory</h2>
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Search size={18} /></div>
          <input type="text" className="input-field pl-10 py-2 min-w-[250px]" placeholder="Search employees..." />
        </div>
      </div>

      <div className="card">
        {loading ? <p className="text-slate-500 animate-pulse">Loading directory...</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Employee</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Role</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Email</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Status</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shadow-sm">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{user.name}</p>
                          <p className="text-xs text-slate-500">{user.employeeId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{user.role}</td>
                    <td className="py-3 px-4 text-slate-600">{user.email}</td>
                    <td className="py-3 px-4"><span className="badge badge-success">Active</span></td>
                    <td className="py-3 px-4 text-right">
                      <button className="text-slate-400 hover:text-primary transition-colors"><Edit size={16}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
