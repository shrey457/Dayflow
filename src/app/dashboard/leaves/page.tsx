"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Search, Check, Plus, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import type { LeaveAllocation, LeaveRecord, UserProfile } from "@/types/hrms";

function getLocalDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function calcDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  if (e < s) return 0;
  return Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
}

export default function LeavesPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [allocations, setAllocations] = useState<LeaveAllocation[]>([]);
  const [balances, setBalances] = useState({ paid: 24, sick: 7 });
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"requests" | "allocations">("requests");
  const [statusFilter, setStatusFilter] = useState<"all" | "Pending" | "Approved" | "Rejected">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState("");
  const [modalError, setModalError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    type: "Paid",
    startDate: "",
    endDate: "",
    remarks: "",
  });

  const fetchLeaves = useCallback(() => {
    fetch("/api/leaves")
      .then((res) => (res.ok ? res.json() : { leaves: [] }))
      .then((d) => {
        setLeaves(d.leaves || []);
        if (d.allocations) setAllocations(d.allocations);
        if (d.balances) setBalances(d.balances);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.user) {
          setUser(d.user);
          fetchLeaves();
        }
      });
  }, [fetchLeaves]);

  const filteredLeaves = leaves.filter((l) => {
    const matchesStatus = statusFilter === "all" || l.status === statusFilter;
    const matchesSearch =
      !searchQuery ||
      Boolean(l.user?.name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      Boolean(l.user?.employeeId?.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const requestedDays = calcDays(formData.startDate, formData.endDate);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    if (requestedDays <= 0) {
      setModalError("End date must be on or after start date.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setShowApplyModal(false);
        setFormData({ type: "Paid", startDate: "", endDate: "", remarks: "" });
        fetchLeaves();
      } else {
        const data = await res.json();
        setModalError(data.error || "Failed to submit leave request.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (
    id: string,
    status: "Approved" | "Rejected",
    adminComments?: string
  ) => {
    const res = await fetch(`/api/leaves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminComments }),
    });
    if (res.ok) {
      if (status === "Rejected") setShowRejectModal(null);
      fetchLeaves();
    } else {
      const data = await res.json();
      alert(data.error || "Action failed");
    }
  };

  if (!user) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading time off...</div>;
  }

  const isAdmin = user.role === "Admin";
  const todayLocal = getLocalDateStr();

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const stepMonth = (delta: number) => {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalMonth(d.getMonth());
    setCalYear(d.getFullYear());
  };

  const statusBadge = (status: string) => {
    if (status === "Approved") return "badge-success";
    if (status === "Rejected") return "badge-danger";
    return "badge-warning";
  };

  const paidPct = Math.round((balances.paid / 24) * 100);
  const sickPct = Math.round((balances.sick / 7) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Time Off
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
            {isAdmin
              ? "Review team leave requests and track annual time-off balances."
              : "Check your leave balances, submit requests, and track approvals."}
          </p>
        </div>
        {!isAdmin && (
          <button
            type="button"
            onClick={() => {
              setModalError("");
              setShowApplyModal(true);
            }}
            className="btn btn-primary shrink-0"
          >
            <Plus size={16} /> Request Time Off
          </button>
        )}
      </div>

      {/* Leave Balance Cards (Employees) or Tabs (Admins) */}
      {!isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-600 dark:text-zinc-400">
                Paid Time Off
              </span>
              <span className="badge badge-info">Annual Pool</span>
            </div>
            <div className="flex items-baseline gap-1.5 mb-3">
              <span className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                {balances.paid}
              </span>
              <span className="text-xs text-slate-500 dark:text-zinc-400">
                / 24 days available
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${paidPct}%` }}
              />
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-600 dark:text-zinc-400">
                Sick Leave
              </span>
              <span className="badge badge-success">Medical Pool</span>
            </div>
            <div className="flex items-baseline gap-1.5 mb-3">
              <span className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                {balances.sick}
              </span>
              <span className="text-xs text-slate-500 dark:text-zinc-400">
                / 7 days available
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${sickPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Admin View */}
      {isAdmin ? (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-white dark:bg-[#111113] p-1 rounded-lg border border-slate-200/80 dark:border-zinc-800/80 w-fit">
              <button
                type="button"
                onClick={() => setActiveTab("requests")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === "requests"
                    ? "bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
                }`}
              >
                Requests ({leaves.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("allocations")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === "allocations"
                    ? "bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
                }`}
              >
                Balances ({allocations.length})
              </button>
            </div>

            {activeTab === "requests" && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as "all" | "Pending" | "Approved" | "Rejected"
                    )
                  }
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-medium text-slate-700 dark:text-zinc-200 outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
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
            )}
          </div>

          {activeTab === "requests" ? (
            <div className="card p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400 font-medium uppercase tracking-wider">
                      <th className="py-3 px-6">Employee</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Dates</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Reason</th>
                      <th className="py-3 px-6 text-right">Status / Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-500">
                          Loading requests...
                        </td>
                      </tr>
                    ) : filteredLeaves.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-500">
                          No time-off requests found.
                        </td>
                      </tr>
                    ) : (
                      filteredLeaves.map((leave) => {
                        const days = calcDays(leave.startDate, leave.endDate);
                        return (
                          <tr
                            key={leave.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                          >
                            <td className="py-3.5 px-6">
                              <p className="font-medium text-slate-900 dark:text-zinc-100">
                                {leave.user?.name || "Unknown"}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                                {leave.user?.employeeId}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="badge badge-neutral">{leave.type}</span>
                            </td>
                            <td className="py-3.5 px-4 tabular-nums text-slate-600 dark:text-zinc-300 text-xs">
                              {new Date(leave.startDate).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                timeZone: "UTC",
                              })}{" "}
                              –{" "}
                              {new Date(leave.endDate).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                                timeZone: "UTC",
                              })}
                            </td>
                            <td className="py-3.5 px-4 tabular-nums text-slate-700 dark:text-zinc-300">
                              {days} {days === 1 ? "day" : "days"}
                            </td>
                            <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400 max-w-[200px] truncate">
                              {leave.remarks || "-"}
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              {leave.status === "Pending" ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowRejectModal(leave.id);
                                      setRejectComment("");
                                    }}
                                    className="btn btn-secondary h-7 px-2.5 text-xs text-rose-600 dark:text-rose-400"
                                  >
                                    <X size={13} /> Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAction(leave.id, "Approved")}
                                    className="btn btn-primary h-7 px-2.5 text-xs"
                                  >
                                    <Check size={13} /> Approve
                                  </button>
                                </div>
                              ) : (
                                <span className={`badge ${statusBadge(leave.status)}`}>
                                  {leave.status}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="card p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400 font-medium uppercase tracking-wider">
                      <th className="py-3 px-6">Employee</th>
                      <th className="py-3 px-4 text-center">Paid Leave Available</th>
                      <th className="py-3 px-6 text-center">Sick Leave Available</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                    {allocations.map((a) => (
                      <tr
                        key={a.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                      >
                        <td className="py-3.5 px-6">
                          <span className="font-medium text-slate-900 dark:text-zinc-100">
                            {a.name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono ml-2">
                            {a.employeeId}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center tabular-nums font-medium text-indigo-600 dark:text-indigo-400">
                          {a.paidAvailable} / {a.paidTotal} days
                        </td>
                        <td className="py-3.5 px-6 text-center tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                          {a.sickAvailable} / {a.sickTotal} days
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Employee View: Request History + Clean Monthly Calendar */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Request History Table */}
          <div className="lg:col-span-2 card p-0 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200/80 dark:border-zinc-800/80 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                My Time Off Requests
              </h2>
              <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                {leaves.length} total
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400 font-medium uppercase tracking-wider">
                    <th className="py-3 px-6">Type</th>
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-4">Days</th>
                    <th className="py-3 px-4">Notes</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        Loading requests...
                      </td>
                    </tr>
                  ) : leaves.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        You haven&apos;t submitted any time-off requests yet.
                      </td>
                    </tr>
                  ) : (
                    leaves.map((leave) => {
                      const days = calcDays(leave.startDate, leave.endDate);
                      return (
                        <tr
                          key={leave.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                        >
                          <td className="py-3.5 px-6 font-medium text-slate-800 dark:text-zinc-200">
                            {leave.type}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-xs text-slate-600 dark:text-zinc-300">
                            {new Date(leave.startDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              timeZone: "UTC",
                            })}{" "}
                            –{" "}
                            {new Date(leave.endDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              timeZone: "UTC",
                            })}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-slate-700 dark:text-zinc-300">
                            {days}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-zinc-400 max-w-[180px] truncate">
                            {leave.adminComments || leave.remarks || "-"}
                          </td>
                          <td className="py-3.5 px-6 text-right">
                            <span className={`badge ${statusBadge(leave.status)}`}>
                              {leave.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Monthly Leave Calendar */}
          <div className="card p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-zinc-100">
                <CalendarIcon size={15} className="text-indigo-600 dark:text-indigo-400" />
                {monthNames[calMonth]} {calYear}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  className="btn btn-secondary h-7 w-7 p-0"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  className="btn btn-secondary h-7 w-7 p-0"
                  aria-label="Next month"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400 mb-2">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(
                    day
                  ).padStart(2, "0")}`;

                  let status: string | null = null;
                  for (const l of leaves) {
                    const s = new Date(l.startDate).toISOString().split("T")[0];
                    const e = new Date(l.endDate).toISOString().split("T")[0];
                    if (dateStr >= s && dateStr <= e) {
                      status = l.status;
                      break;
                    }
                  }

                  let cellClass =
                    "text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800";
                  if (status === "Approved") {
                    cellClass = "bg-emerald-600 text-white font-medium";
                  } else if (status === "Pending") {
                    cellClass = "bg-amber-400 text-amber-950 font-medium";
                  } else if (status === "Rejected") {
                    cellClass = "line-through text-rose-500 font-medium";
                  }

                  return (
                    <div
                      key={day}
                      className={`h-8 w-8 mx-auto rounded-lg flex items-center justify-center ${cellClass}`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> Approved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-rose-500" /> Rejected
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Request Time Off Modal (Employees Only) */}
      {!isAdmin && showApplyModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <div className="flex justify-between items-center pb-4 mb-5 border-b border-slate-100 dark:border-zinc-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                Request Time Off
              </h2>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
              >
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
                {modalError}
              </div>
            )}

            <form onSubmit={handleApply} className="space-y-4">
              <div className="input-group">
                <label className="input-label">Leave Type</label>
                <select
                  className="input-field"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  required
                >
                  <option value="Paid">Paid Time Off</option>
                  <option value="Sick">Sick Leave</option>
                  <option value="Unpaid">Unpaid Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label">Start Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={formData.startDate}
                    min={todayLocal}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">End Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={formData.endDate}
                    min={formData.startDate || todayLocal}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 text-xs">
                <span className="text-slate-500 dark:text-zinc-400">Requested Duration</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {requestedDays} {requestedDays === 1 ? "day" : "days"}
                </span>
              </div>

              <div className="input-group">
                <label className="input-label">Reason / Remarks</label>
                <textarea
                  rows={3}
                  className="textarea-field"
                  placeholder="Optional note for your manager..."
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-sm p-6 shadow-xl">
            <h2 className="text-base font-semibold mb-3 text-slate-900 dark:text-zinc-100">
              Reject Leave Request
            </h2>
            <div className="input-group mb-5">
              <label className="input-label">Reason for rejection</label>
              <textarea
                className="textarea-field"
                rows={3}
                placeholder="Provide a brief explanation..."
                value={rejectComment}
                onChange={(e) => setRejectComment(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRejectModal(null)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleAction(showRejectModal, "Rejected", rejectComment)}
                className="btn bg-rose-600 text-white hover:bg-rose-700"
                disabled={!rejectComment.trim()}
              >
                Reject Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
