"use client";
import { useState, useEffect } from "react";
import { Plus, Check, X, Search, Calendar as CalendarIcon, Upload } from "lucide-react";

export default function LeavesPage() {
  const [user, setUser] = useState<any>(null);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [balances, setBalances] = useState({ paid: 24, sick: 7 });
  const [loading, setLoading] = useState(true);
  
  // Admin Search & Tabs
  const [activeTab, setActiveTab] = useState("Time Off");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState("");

  const [formData, setFormData] = useState({
    type: "Paid",
    startDate: "",
    endDate: "",
    remarks: ""
  });

  const fetchLeaves = () => {
    fetch("/api/leaves")
      .then(res => res.json())
      .then(d => {
        setLeaves(d.leaves || []);
        if (d.allocations) setAllocations(d.allocations);
        if (d.balances) setBalances(d.balances);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then(res => res.json())
      .then(d => {
        setUser(d.user);
        fetchLeaves();
      });
  }, []);

  // Filter for Admin Table
  const filteredLeaves = leaves.filter(l => {
    if (!searchQuery) return true;
    const nameMatch = l.user?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    return nameMatch;
  });

  // Calculate allocation days dynamically
  const calcDays = (start: string, end: string) => {
    if (!start || !end) return 0;
    const s = new Date(start);
    const e = new Date(end);
    if (e < s) return 0;
    return Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
  };
  const requestedDays = calcDays(formData.startDate, formData.endDate);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requestedDays <= 0) return alert("End date must be on or after start date.");
    const res = await fetch("/api/leaves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      setShowApplyModal(false);
      setFormData({ type: "Paid", startDate: "", endDate: "", remarks: "" });
      fetchLeaves();
    } else {
      alert((await res.json()).error);
    }
  };

  const handleAction = async (id: string, status: "Approved" | "Rejected", adminComments?: string) => {
    const res = await fetch(`/api/leaves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminComments })
    });
    if (res.ok) {
      if (status === "Rejected") setShowRejectModal(null);
      fetchLeaves();
    } else {
      alert((await res.json()).error);
    }
  };

  // Helper for calendar
  const currentYear = new Date().getFullYear();
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  
  // A simplistic calendar generator
  const renderCalendar = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6">
        {months.map((monthName, mIndex) => {
          const firstDay = new Date(currentYear, mIndex, 1).getDay();
          const daysInMonth = new Date(currentYear, mIndex + 1, 0).getDate();
          
          return (
            <div key={monthName} className="text-sm">
              <h3 className="font-bold mb-2 text-slate-800">{monthName} {currentYear}</h3>
              <div className="grid grid-cols-7 gap-1 text-center text-xs mb-1 font-semibold text-slate-500">
                {['S','M','T','W','T','F','S'].map((d,i) => <div key={i}>{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {Array.from({length: firstDay}).map((_, i) => <div key={`empty-${i}`}></div>)}
                {Array.from({length: daysInMonth}).map((_, i) => {
                  const day = i + 1;
                  const dateStr = `${currentYear}-${String(mIndex+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                  
                  // Check if this date has a leave
                  let status = null;
                  for (const l of leaves) {
                    const s = new Date(l.startDate).toISOString().split("T")[0];
                    const e = new Date(l.endDate).toISOString().split("T")[0];
                    if (dateStr >= s && dateStr <= e) {
                      status = l.status;
                      break;
                    }
                  }

                  let bgClass = "hover:bg-slate-100 rounded-full w-6 h-6 flex items-center justify-center mx-auto";
                  let textClass = "";

                  if (status === "Approved") {
                    bgClass = "bg-indigo-600 rounded-full w-6 h-6 flex items-center justify-center mx-auto text-white shadow-sm";
                  } else if (status === "Pending") {
                    bgClass = "bg-yellow-400 rounded-full w-6 h-6 flex items-center justify-center mx-auto text-yellow-900 shadow-sm";
                  } else if (status === "Rejected") {
                    // Refused is line-through
                    textClass = "line-through text-red-500 font-bold";
                  }

                  return (
                    <div key={day} className="py-1">
                      <div className={`${bgClass} ${textClass}`}>{day}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (!user) return <div className="p-12 text-center text-slate-500 animate-pulse">Loading...</div>;

  const isAdmin = user.role === "Admin";

  return (
    <div className="max-w-7xl mx-auto">
      {/* Top Navigation Simulation (handled by layout typically, but per wireframe we show tabs here) */}
      <div className="flex gap-4 mb-4 border-b border-slate-200 dark:border-[#333]">
        {isAdmin && (
          <>
            <button onClick={() => setActiveTab("Time Off")} className={`px-4 py-2 text-sm font-semibold transition-colors ${activeTab === "Time Off" ? "border-b-2 border-primary text-primary" : "text-slate-500"}`}>Time Off</button>
            <button onClick={() => setActiveTab("Allocation")} className={`px-4 py-2 text-sm font-semibold transition-colors ${activeTab === "Allocation" ? "border-b-2 border-primary text-primary" : "text-slate-500"}`}>Allocation</button>
          </>
        )}
      </div>

      {/* Admin Action Bar (Search & New) */}
      {isAdmin && activeTab === "Time Off" && (
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => setShowApplyModal(true)} className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-md uppercase tracking-wide text-sm transition-colors">
            NEW
          </button>
          <div className="relative w-64">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Search size={16}/></div>
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border border-slate-600 rounded-full py-1.5 pl-9 pr-4 text-sm text-slate-200 focus:border-primary outline-none" 
              placeholder="Searchbar" 
            />
          </div>
        </div>
      )}
      
      {/* Employee Action Bar (New) */}
      {!isAdmin && (
        <div className="mb-6">
          <button onClick={() => setShowApplyModal(true)} className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-md uppercase tracking-wide text-sm transition-colors">
            NEW
          </button>
        </div>
      )}

      {/* Summary Header */}
      {activeTab === "Time Off" && (
        <div className="flex mb-6 bg-[#1a1a1a] rounded-lg p-6 border border-[#333] shadow-lg text-center divide-x divide-[#333]">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-blue-400 mb-1">Paid time Off</h3>
            <p className="text-slate-300 font-mono">{isAdmin ? "Total Balances Overview" : `${balances.paid} Days Available`}</p>
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-cyan-400 mb-1">Sick time off</h3>
            <p className="text-slate-300 font-mono">{isAdmin ? "Total Balances Overview" : `${balances.sick} Days Available`}</p>
          </div>
        </div>
      )}

      {/* Admin Time Off Table */}
      {isAdmin && activeTab === "Time Off" && (
        <div className="card !p-0 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#111] border-b border-slate-200 dark:border-[#333] text-sm text-slate-500 font-semibold tracking-wider">
                  <th className="p-4 pl-6 border-r border-slate-200 dark:border-[#333]">Name</th>
                  <th className="p-4 border-r border-slate-200 dark:border-[#333]">Start Date</th>
                  <th className="p-4 border-r border-slate-200 dark:border-[#333]">End Date</th>
                  <th className="p-4 border-r border-slate-200 dark:border-[#333]">Time off Type</th>
                  <th className="p-4 border-r border-slate-200 dark:border-[#333]">Status</th>
                  <th className="p-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#252525]">
                {loading ? (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-500">Loading requests...</td></tr>
                ) : filteredLeaves.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-500">No time-off requests found.</td></tr>
                ) : filteredLeaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-slate-50/50 dark:hover:bg-[#1a1a1a]/50 transition-colors">
                    <td className="p-4 pl-6 border-r border-slate-200 dark:border-[#333] font-medium text-slate-800 dark:text-slate-200">
                      [{leave.user?.name}]
                    </td>
                    <td className="p-4 border-r border-slate-200 dark:border-[#333] font-mono text-slate-600 dark:text-slate-400">
                      {new Date(leave.startDate).toLocaleDateString('en-GB')}
                    </td>
                    <td className="p-4 border-r border-slate-200 dark:border-[#333] font-mono text-slate-600 dark:text-slate-400">
                      {new Date(leave.endDate).toLocaleDateString('en-GB')}
                    </td>
                    <td className="p-4 border-r border-slate-200 dark:border-[#333] font-medium text-blue-500 dark:text-blue-400">
                      {leave.type} time Off
                    </td>
                    <td className="p-4 border-r border-slate-200 dark:border-[#333]">
                      {leave.status === "Pending" ? (
                        <div className="flex gap-2 items-center">
                          <button onClick={() => { setShowRejectModal(leave.id); setRejectComment(""); }} className="w-8 h-4 rounded bg-red-400 hover:bg-red-500 transition-colors" title="Reject"></button>
                          <button onClick={() => handleAction(leave.id, "Approved")} className="w-8 h-4 rounded bg-green-500 hover:bg-green-600 transition-colors" title="Approve"></button>
                        </div>
                      ) : (
                        <span className={`text-xs uppercase tracking-wide font-bold ${
                          leave.status === 'Approved' ? 'text-green-500' : 'text-red-500'
                        }`}>{leave.status}</span>
                      )}
                    </td>
                    <td className="p-2">
                      <div className="w-8 h-8 bg-slate-200 dark:bg-[#333] rounded-md mx-auto"></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Allocation View */}
      {isAdmin && activeTab === "Allocation" && (
        <div className="card !p-0 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#111] border-b border-slate-200 dark:border-[#333] text-sm text-slate-500 font-semibold tracking-wider">
                <th className="p-4 pl-6">Employee</th>
                <th className="p-4 text-center">Paid Available</th>
                <th className="p-4 text-center">Sick Available</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#252525]">
              {allocations.map(a => (
                <tr key={a.id} className="hover:bg-slate-50/50 dark:hover:bg-[#1a1a1a]/50">
                  <td className="p-4 pl-6 text-slate-800 dark:text-slate-200 font-medium">{a.name} <span className="text-slate-500 text-xs ml-2">{a.employeeId}</span></td>
                  <td className="p-4 text-center font-mono text-emerald-600 dark:text-emerald-400">{a.paidAvailable} / {a.paidTotal}</td>
                  <td className="p-4 text-center font-mono text-emerald-600 dark:text-emerald-400">{a.sickAvailable} / {a.sickTotal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Employee Calendar View */}
      {!isAdmin && (
        <div className="flex flex-col xl:flex-row gap-6 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex-1 bg-white rounded-lg shadow-sm text-slate-900 border border-slate-200">
            {renderCalendar()}
          </div>
          
          {/* Legend Sidebar */}
          <div className="w-full xl:w-64 bg-white rounded-lg shadow-sm border border-slate-200 p-6 text-slate-900">
            <h3 className="font-bold text-sm mb-4">Legend</h3>
            <div className="space-y-3 mb-8 text-sm font-medium">
              <div className="flex items-center gap-2"><div className="w-4 h-4 bg-indigo-600 rounded-sm"></div> Validated</div>
              <div className="flex items-center gap-2"><div className="w-4 h-4 bg-yellow-400 rounded-sm"></div> To Approve</div>
              <div className="flex items-center gap-2"><div className="w-4 h-0 border-t-2 border-red-500"></div> Refused</div>
            </div>

            <h3 className="font-bold text-sm mb-4">Public Holidays</h3>
            <div className="space-y-2 text-xs font-semibold text-slate-600">
              <p>Jan 14, {currentYear} : Kite Festival</p>
              <p>Jan 26, {currentYear} : Republic Day</p>
              <p>Mar 4, {currentYear} : Dhuleti</p>
              <p>Aug 15, {currentYear} : Independence Day</p>
              <p>Aug 28, {currentYear} : Rakhi</p>
              <p>Oct 2, {currentYear} : Gandhi Jayanti</p>
              <p>Nov 8, {currentYear} : Diwali</p>
              <p>Nov 10, {currentYear} : New Year</p>
              <p>Nov 11, {currentYear} : Bhai Duj</p>
            </div>
          </div>
        </div>
      )}

      {/* NEW Request Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 text-slate-800 dark:text-slate-200">
          <div className="bg-white dark:bg-[#1e1e1e] border border-slate-200 dark:border-[#333] rounded-2xl w-full max-w-lg p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-8 pb-4 border-b border-slate-100 dark:border-[#333]">
              <h2 className="text-xl font-mono text-slate-800 dark:text-slate-100 font-bold">Time off Type Request</h2>
              <button onClick={() => setShowApplyModal(false)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white"><X size={20}/></button>
            </div>
            
            <form onSubmit={handleApply} className="space-y-6 font-mono text-sm">
              <div className="flex items-center">
                <label className="w-32 text-slate-500 dark:text-slate-400">Employee</label>
                <div className="flex-1 text-blue-500 dark:text-blue-400 font-medium">[{user.name}]</div>
              </div>
              
              <div className="flex items-center">
                <label className="w-32 text-slate-500 dark:text-slate-400">Time off Type</label>
                <select className="flex-1 bg-transparent border border-slate-300 dark:border-[#333] rounded p-2 text-blue-500 dark:text-blue-400 outline-none" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} required>
                  <option value="Paid" className="bg-white dark:bg-[#1e1e1e] text-slate-800 dark:text-slate-200">Paid time off</option>
                  <option value="Sick" className="bg-white dark:bg-[#1e1e1e] text-slate-800 dark:text-slate-200">Sick Leave</option>
                  <option value="Unpaid" className="bg-white dark:bg-[#1e1e1e] text-slate-800 dark:text-slate-200">Unpaid Leaves</option>
                </select>
              </div>

              <div className="flex items-center">
                <label className="w-32 text-slate-500 dark:text-slate-400">Validity Period</label>
                <div className="flex-1 flex items-center gap-4 text-blue-500 dark:text-blue-400">
                  <input type="date" className="bg-transparent border border-slate-300 dark:border-[#333] p-1 rounded outline-none w-32" value={formData.startDate} min={new Date().toISOString().split("T")[0]} onChange={e => setFormData({...formData, startDate: e.target.value})} required />
                  <span className="text-slate-400">To</span>
                  <input type="date" className="bg-transparent border border-slate-300 dark:border-[#333] p-1 rounded outline-none w-32" value={formData.endDate} min={formData.startDate || new Date().toISOString().split("T")[0]} onChange={e => setFormData({...formData, endDate: e.target.value})} required />
                </div>
              </div>

              <div className="flex items-center">
                <label className="w-32 text-slate-500 dark:text-slate-400">Allocation</label>
                <div className="flex-1 text-blue-500 dark:text-blue-400 font-bold">
                  {requestedDays.toFixed(2).padStart(5, '0')} <span className="text-slate-500 dark:text-slate-400 ml-4 font-normal">Days</span>
                </div>
              </div>

              <div className="flex items-center">
                <label className="w-32 text-slate-500 dark:text-slate-400">Attachment:</label>
                <div className="flex-1 flex items-center gap-4">
                  <button type="button" className="p-2 bg-blue-600 rounded text-white shadow hover:bg-blue-700 transition-colors"><Upload size={16}/></button>
                  <span className="text-slate-500 dark:text-slate-400 text-xs">(For sick leave certificate)</span>
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button type="submit" className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded font-sans font-medium transition-colors">Submit</button>
                <button type="button" onClick={() => setShowApplyModal(false)} className="px-6 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-[#333] dark:hover:bg-[#444] text-slate-800 dark:text-white rounded font-sans transition-colors">Discard</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-sm animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold mb-4 text-danger flex items-center gap-2"><X size={20}/> Reject Request</h2>
            <div className="input-group">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Reason for Rejection</label>
              <textarea className="input-field" rows={3} value={rejectComment} onChange={e => setRejectComment(e.target.value)} required></textarea>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowRejectModal(null)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#252525] rounded-md transition-colors">Cancel</button>
              <button onClick={() => handleAction(showRejectModal, "Rejected", rejectComment)} className="btn bg-danger text-white hover:bg-red-600" disabled={!rejectComment}>Reject Leave</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
