"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, Edit, UserPlus } from "lucide-react";
import type { UserProfile } from "@/types/hrms";

export default function EmployeesPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/users")
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data) => setUsers(data.users || []))
      .finally(() => setLoading(false));
  }, []);

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Employee Directory
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
            Search all team members and manage their profiles.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-9 h-9"
              placeholder="Search employees..."
            />
          </div>
          <Link href="/register" className="btn btn-primary shrink-0">
            <UserPlus size={15} /> Add
          </Link>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading directory...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400 font-medium uppercase tracking-wider">
                  <th className="py-3 px-6">Employee</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Today</th>
                  <th className="py-3 px-6 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                {filteredUsers.map((user) => {
                  const att = user.attendances?.[0];
                  const statusLabel = att
                    ? att.checkOutTime
                      ? "Shift done"
                      : att.status
                    : "Offline";
                  const badgeClass = att
                    ? att.checkOutTime
                      ? "badge-info"
                      : "badge-success"
                    : "badge-neutral";

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                    >
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 flex items-center justify-center font-semibold text-xs">
                            {user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 dark:text-zinc-100">
                              {user.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                              {user.employeeId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 dark:text-zinc-300">
                        {user.role}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-400">
                        {user.email}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`badge ${badgeClass}`}>{statusLabel}</span>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <Link
                          href={`/dashboard/profile/${user.id}`}
                          className="btn btn-secondary h-7 px-2.5 text-xs"
                        >
                          <Edit size={13} /> Edit
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No employees found.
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
