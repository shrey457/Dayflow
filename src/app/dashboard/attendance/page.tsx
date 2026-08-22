"use client";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Search, Calendar as CalendarIcon, Clock } from "lucide-react";

export default function AttendancePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  
  // Admin Filters
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Employee Month Filters
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  useEffect(() => {
    fetch("/api/auth/me")
      .then(res => res.json())
      .then(d => setUser(d.user));
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    
    let url = "/api/attendance";
    if (user.role === "Admin") {
      url += `?date=${selectedDate}`;
    } else {
      url += `?month=${selectedMonth}`;
    }

    fetch(url)
      .then(res => res.json())
      .then(d => {
        setData(d.attendance || []);
        if (d.summary) setSummary(d.summary);
      })
      .finally(() => setLoading(false));
  }, [user, selectedDate, selectedMonth]);

  const filteredData = data.filter(record => {
    if (user?.role !== "Admin") return true;
    if (!searchQuery) return true;
    const nameMatch = record.user?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    const idMatch = record.user?.employeeId?.toLowerCase().includes(searchQuery.toLowerCase());
    return nameMatch || idMatch;
  });

  const changeDate = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const changeMonth = (months: number) => {
    const [y, m] = selectedMonth.split('-');
    const d = new Date(parseInt(y), parseInt(m) - 1 + months, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const calculateHours = (checkIn: string, checkOut: string | null) => {
    if (!checkIn || !checkOut) return { work: "-", extra: "-" };
    const inTime = new Date(checkIn).getTime();
    const outTime = new Date(checkOut).getTime();
    const diffHours = (outTime - inTime) / (1000 * 60 * 60);
    
    const workHours = Math.min(diffHours, 8);
    const extraHours = Math.max(0, diffHours - 8);
    
    return {
      work: workHours.toFixed(1) + " hrs",
      extra: extraHours > 0 ? extraHours.toFixed(1) + " hrs" : "0 hrs"
    };
  };

  if (!user) return <div className="p-12 text-center text-slate-500 animate-pulse">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">Attendance</h1>

      {user.role === "Admin" ? (
        // ================= ADMIN VIEW =================
        <div className="animate-in fade-in slide-in-from-bottom-2">
          {/* Admin Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 bg-white dark:bg-[#1a1a1a] p-4 rounded-xl border border-slate-200 dark:border-[#333]">
            <div className="flex items-center gap-4">
              <button onClick={() => changeDate(-1)} className="p-2 hover:bg-slate-100 dark:hover:bg-[#252525] rounded-full transition-colors"><ChevronLeft size={20}/></button>
              <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                <CalendarIcon size={18} className="text-primary"/>
                <input 
                  type="date" 
                  value={selectedDate} 
                  onChange={e => setSelectedDate(e.target.value)}
                  className="bg-transparent outline-none cursor-pointer"
                />
              </div>
              <button onClick={() => changeDate(1)} className="p-2 hover:bg-slate-100 dark:hover:bg-[#252525] rounded-full transition-colors"><ChevronRight size={20}/></button>
            </div>
            
            <div className="relative w-full sm:w-64">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Search size={16}/></div>
              <input 
                type="text" 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="input-field pl-9" 
                placeholder="Search employee..." 
              />
            </div>
          </div>

          {/* Admin Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th colSpan={5} className="p-4 bg-white dark:bg-[#151515] text-center font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-[#333]">
                      {new Date(selectedDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </th>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-[#111] border-b border-slate-200 dark:border-[#333] text-sm text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="p-4 pl-6">Employee</th>
                    <th className="p-4">Check In</th>
                    <th className="p-4">Check Out</th>
                    <th className="p-4">Work Hours</th>
                    <th className="p-4 pr-6">Extra Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#252525]">
                  {loading ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading records...</td></tr>
                  ) : filteredData.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-500">No attendance records found for this date.</td></tr>
                  ) : filteredData.map((record) => {
                    const hours = calculateHours(record.checkInTime, record.checkOutTime);
                    return (
                      <tr key={record.id} className="hover:bg-slate-50/50 dark:hover:bg-[#1a1a1a]/50 transition-colors">
                        <td className="p-4 pl-6 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                            {record.user?.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{record.user?.name}</p>
                            <p className="text-xs text-slate-400">{record.user?.employeeId}</p>
                          </div>
                        </td>
                        <td className="p-4 text-sm font-medium">
                          {record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "-"}
                        </td>
                        <td className="p-4 text-sm font-medium">
                          {record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : <span className="badge badge-warning">Active</span>}
                        </td>
                        <td className="p-4 text-sm font-mono text-slate-600 dark:text-slate-400">{hours.work}</td>
                        <td className="p-4 pr-6 text-sm font-mono text-emerald-600 dark:text-emerald-400">{hours.extra}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        // ================= EMPLOYEE VIEW =================
        <div className="animate-in fade-in slide-in-from-bottom-2">
          {/* Summary Badges & Month Control */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
            <div className="flex items-center gap-4 bg-white dark:bg-[#1a1a1a] p-2 px-4 rounded-full border border-slate-200 dark:border-[#333] shadow-sm">
              <button onClick={() => changeMonth(-1)} className="p-1 hover:text-primary transition-colors"><ChevronLeft size={20}/></button>
              <input 
                type="month" 
                value={selectedMonth} 
                onChange={e => setSelectedMonth(e.target.value)}
                className="bg-transparent font-medium text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
              />
              <button onClick={() => changeMonth(1)} className="p-1 hover:text-primary transition-colors"><ChevronRight size={20}/></button>
            </div>
            
            <div className="flex flex-wrap gap-4 w-full md:w-auto">
              <div className="card !p-4 flex-1 flex flex-col items-center justify-center min-w-[120px]">
                <p className="text-[10px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1 text-center">Days Present</p>
                <p className="text-2xl font-bold text-emerald-500">{summary?.daysPresent || 0}</p>
              </div>
              <div className="card !p-4 flex-1 flex flex-col items-center justify-center min-w-[120px]">
                <p className="text-[10px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1 text-center">Leaves Count</p>
                <p className="text-2xl font-bold text-yellow-500">{summary?.leavesCount || 0}</p>
              </div>
              <div className="card !p-4 flex-1 flex flex-col items-center justify-center min-w-[120px]">
                <p className="text-[10px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1 text-center">Total Working Days</p>
                <p className="text-2xl font-bold text-primary">{summary?.totalWorkingDays || 0}</p>
              </div>
              <div className="card !p-4 flex-1 flex flex-col items-center justify-center min-w-[120px] border-emerald-500/20 bg-emerald-50 dark:bg-emerald-500/5">
                <p className="text-[10px] sm:text-xs text-emerald-600 dark:text-emerald-500 font-semibold uppercase tracking-wider mb-1 text-center">Payable Days</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{summary?.payableDays || 0}</p>
              </div>
            </div>
          </div>

          {/* Employee Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th colSpan={5} className="p-4 bg-white dark:bg-[#151515] text-center font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-[#333]">
                      {new Date(selectedMonth + "-01").toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                    </th>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-[#111] border-b border-slate-200 dark:border-[#333] text-sm text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="p-4 pl-6">Date</th>
                    <th className="p-4">Check In</th>
                    <th className="p-4">Check Out</th>
                    <th className="p-4">Work Hours</th>
                    <th className="p-4 pr-6">Extra Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#252525]">
                  {loading ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading records...</td></tr>
                  ) : data.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-500">No attendance records found for this month.</td></tr>
                  ) : data.map((record) => {
                    const hours = calculateHours(record.checkInTime, record.checkOutTime);
                    return (
                      <tr key={record.id} className="hover:bg-slate-50/50 dark:hover:bg-[#1a1a1a]/50 transition-colors">
                        <td className="p-4 pl-6 font-medium text-slate-800 dark:text-slate-200">
                          {new Date(record.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                        </td>
                        <td className="p-4 text-sm font-medium">
                          {record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "-"}
                        </td>
                        <td className="p-4 text-sm font-medium">
                          {record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : <span className="badge badge-warning">Active</span>}
                        </td>
                        <td className="p-4 text-sm font-mono text-slate-600 dark:text-slate-400">{hours.work}</td>
                        <td className="p-4 pr-6 text-sm font-mono text-emerald-600 dark:text-emerald-400">{hours.extra}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
