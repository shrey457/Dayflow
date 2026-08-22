"use client";

import { useState, useEffect } from "react";

export default function AdminLeavesPage() {
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchLeaves = async () => {
    try {
      const res = await fetch("/api/leaves");
      const data = await res.json();
      setLeaves(data.leaves || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleUpdate = async (id: string, status: string) => {
    setActionId(id);
    try {
      const res = await fetch(`/api/leaves/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminComments: status === 'Approved' ? 'Approved by Admin' : 'Rejected' })
      });
      if (res.ok) fetchLeaves();
      else alert("Failed to update status");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Leave Request Queue</h2>

      <div className="card">
        {loading ? <p className="text-slate-500 animate-pulse">Loading records...</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Type</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Date Range</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Remarks</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm">Status</th>
                  <th className="py-3 px-4 text-slate-500 font-semibold text-sm text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {leaves.map((leave: any) => (
                  <tr key={leave.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 text-slate-700 font-semibold">{leave.type}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{leave.remarks}</td>
                    <td className="py-3 px-4">
                      <span className={`badge ${leave.status === 'Approved' ? 'badge-success' : leave.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}`}>
                        {leave.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {leave.status === "Pending" ? (
                        <div className="flex justify-end gap-2">
                          <button 
                            className="btn btn-primary px-3 py-1 text-xs"
                            onClick={() => handleUpdate(leave.id, "Approved")}
                            disabled={actionId === leave.id}
                          >Approve</button>
                          <button 
                            className="btn btn-secondary px-3 py-1 text-xs text-danger hover:bg-red-50 hover:border-red-200"
                            onClick={() => handleUpdate(leave.id, "Rejected")}
                            disabled={actionId === leave.id}
                          >Reject</button>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-xs">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
                {leaves.length === 0 && (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">No leave requests found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
