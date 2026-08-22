"use client";

import { useState, useEffect } from "react";
import { Search, Plane } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function EmployeeGridPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Derived filtered state for search functionality
  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    fetch("/api/auth/me")
      .then(res => res.json())
      .then(d => {
        if (d.user?.role === "Employee") {
          router.replace("/dashboard/attendance");
        } else {
          fetchUsers();
        }
      });
  }, [router]);

  const fetchUsers = () => {
    fetch("/api/users")
      .then(res => res.json())
      .then(data => {
        const mapped = (data.users || []).map((u: any) => {
          let statusIndicator = 'absent';
          const att = u.attendances?.[0];
          
          if (att) {
            if (att.status === 'Leave') statusIndicator = 'leave';
            else if (att.status === 'Present') {
              statusIndicator = att.checkOutTime ? 'checkedOut' : 'present';
            }
          }
          return { ...u, statusIndicator };
        });
        setEmployees(mapped);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <Link href="/register" className="btn btn-primary bg-[#a855f7] hover:bg-[#9333ea]">
          NEW
        </Link>
        <div className="relative w-full sm:w-72">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            className="input-field pl-10 bg-white dark:bg-[#1a1a1a] !border-slate-200 dark:!border-[#333]" 
            placeholder="Search employees..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center p-8 text-slate-500 animate-pulse">Loading employees...</div>
      ) : filteredEmployees.length === 0 ? (
        <div className="text-center p-12 text-slate-500 card">
          <p className="mb-2">No employees found matching "{searchQuery}"</p>
          <button onClick={() => setSearchQuery("")} className="text-primary hover:underline text-sm font-medium">Clear Search</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredEmployees.map((emp) => (
            <div 
              key={emp.id} 
              className="card relative flex flex-col items-center justify-center p-8 cursor-pointer hover:shadow-md hover:border-primary/50 transition-all dark:hover:bg-[#1f1f1f]"
              onClick={() => router.push(`/dashboard/profile/${emp.id}`)}
            >
              
              {/* Status Indicator */}
              <div className="absolute top-4 right-4">
                {emp.statusIndicator === 'present' && (
                  <div className="w-3 h-3 rounded-full bg-green-500 shadow-md shadow-green-500/40" title="Present" />
                )}
                {emp.statusIndicator === 'checkedOut' && (
                  <div className="w-3 h-3 rounded-full bg-blue-500 shadow-md shadow-blue-500/40" title="Checked Out" />
                )}
                {emp.statusIndicator === 'leave' && (
                  <div title="On Leave">
                    <Plane size={16} className="text-blue-500" />
                  </div>
                )}
                {emp.statusIndicator === 'absent' && (
                  <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-md shadow-yellow-500/40" title="Absent" />
                )}
              </div>

              {/* Avatar */}
              <div className="w-20 h-20 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 flex items-center justify-center text-2xl font-bold mb-4 shadow-sm">
                {emp.name.charAt(0).toUpperCase()}
              </div>
              
              {/* Info */}
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg mb-1">{emp.name}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{emp.employeeId}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
