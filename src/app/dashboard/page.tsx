"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, UserPlus, Users, CheckCircle2, Clock, Plane, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { UserProfile } from "@/types/hrms";

type StatusFilter = "all" | "present" | "checkedOut" | "absent";

export default function EmployeeGridPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(() => {
    fetch("/api/users")
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data) => {
        const mapped = (data.users || []).map((u: UserProfile) => {
          let statusIndicator: UserProfile["statusIndicator"] = "absent";
          const att = u.attendances?.[0];

          if (att) {
            if (att.status === "Leave") statusIndicator = "leave";
            else if (att.status === "Present") {
              statusIndicator = att.checkOutTime ? "checkedOut" : "present";
            }
          }
          return { ...u, statusIndicator };
        });
        setEmployees(mapped);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!d?.user) {
          router.replace("/login");
          return;
        }
        if (d.user.role !== "Admin") {
          router.replace("/dashboard/attendance");
        } else {
          fetchUsers();
        }
      });
  }, [router, fetchUsers]);

  useEffect(() => {
    const onAttendanceUpdated = () => fetchUsers();
    window.addEventListener("attendance-updated", onAttendanceUpdated);
    return () => window.removeEventListener("attendance-updated", onAttendanceUpdated);
  }, [fetchUsers]);

  const counts = {
    all: employees.length,
    present: employees.filter((e) => e.statusIndicator === "present").length,
    checkedOut: employees.filter((e) => e.statusIndicator === "checkedOut").length,
    absent: employees.filter((e) => e.statusIndicator === "absent").length,
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = statusFilter === "all" || emp.statusIndicator === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const statusMeta = (status: UserProfile["statusIndicator"]) => {
    if (status === "present") {
      return { label: "Clocked in", badge: "badge-success" };
    }
    if (status === "checkedOut") {
      return { label: "Shift done", badge: "badge-info" };
    }
    if (status === "leave") {
      return { label: "On leave", badge: "badge-warning" };
    }
    return { label: "Not clocked in", badge: "badge-neutral" };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            People Directory
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
            Manage team members, view live check-in status, and edit profiles.
          </p>
        </div>
        <Link href="/register" className="btn btn-primary shrink-0">
          <UserPlus size={16} /> Add Employee
        </Link>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Total People</p>
            <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : counts.all}
            </p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Active Today</p>
            <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : counts.present}
            </p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Shift Completed</p>
            <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : counts.checkedOut}
            </p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Plane size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Not Clocked In</p>
            <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {loading ? "-" : counts.absent}
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#111113] p-1 rounded-lg border border-slate-200/80 dark:border-zinc-800/80 w-fit">
          {(
            [
              { key: "all", label: `All (${counts.all})` },
              { key: "present", label: `Active (${counts.present})` },
              { key: "checkedOut", label: `Completed (${counts.checkedOut})` },
              { key: "absent", label: `Offline (${counts.absent})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === item.key
                  ? "bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            className="input-field pl-9"
            placeholder="Search by name, ID, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-36 animate-pulse bg-slate-100 dark:bg-zinc-900" />
          ))}
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-sm text-slate-500 dark:text-zinc-400 mb-3">
            No employees match the current search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
            className="btn btn-secondary"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEmployees.map((emp) => {
            const meta = statusMeta(emp.statusIndicator);
            return (
              <Link
                key={emp.id}
                href={`/dashboard/profile/${emp.id}`}
                className="card p-5 group hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 flex items-center justify-center text-base font-semibold shrink-0">
                      {emp.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 dark:text-zinc-100 truncate flex items-center gap-1.5">
                        {emp.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                        {emp.email}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    size={16}
                    className="text-slate-300 dark:text-zinc-600 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors shrink-0"
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800/80">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                      {emp.employeeId}
                    </span>
                    <span className="text-slate-300 dark:text-zinc-700">·</span>
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                      {emp.role}
                    </span>
                  </div>
                  <span className={`badge ${meta.badge}`}>{meta.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
