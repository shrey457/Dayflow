"use client";

import { useState, useEffect, useCallback } from "react";
import { Check, X } from "lucide-react";
import type { LeaveRecord } from "@/types/hrms";

export default function AdminLeavesPage() {
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchLeaves = useCallback(async () => {
    try {
      const res = await fetch("/api/leaves");
      if (res.ok) {
        const data = await res.json();
        setLeaves(data.leaves || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLeaves();
  }, [fetchLeaves]);

  const handleUpdate = async (id: string, status: "Approved" | "Rejected") => {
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
      if (res.ok) await fetchLeaves();
      else alert("Failed to update status");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          Leave Queue
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
          Approve or reject submitted employee time-off requests.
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
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4">Remarks</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                {leaves.map((leave) => (
                  <tr
                    key={leave.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900 dark:text-zinc-100">
                        {leave.user?.name || "Employee"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                        {leave.user?.employeeId}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="badge badge-neutral">{leave.type}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300 tabular-nums text-xs">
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
                    <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400 max-w-xs truncate">
                      {leave.remarks || "-"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`badge ${
                          leave.status === "Approved"
                            ? "badge-success"
                            : leave.status === "Rejected"
                            ? "badge-danger"
                            : "badge-warning"
                        }`}
                      >
                        {leave.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      {leave.status === "Pending" ? (
                        <div className="inline-flex justify-end gap-2">
                          <button
                            type="button"
                            className="btn btn-secondary h-7 px-2.5 text-xs text-rose-600 dark:text-rose-400"
                            onClick={() => handleUpdate(leave.id, "Rejected")}
                            disabled={actionId === leave.id}
                          >
                            <X size={13} /> Reject
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary h-7 px-2.5 text-xs"
                            onClick={() => handleUpdate(leave.id, "Approved")}
                            disabled={actionId === leave.id}
                          >
                            <Check size={13} /> Approve
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
                {leaves.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No leave requests found.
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
