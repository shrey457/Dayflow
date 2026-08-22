"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, Clock, Calendar, Settings, LogOut } from "lucide-react";

export default function Sidebar({ role }: { role: string }) {
  const pathname = usePathname();
  const router = useRouter();
  
  const employeeLinks = [
    { href: "/dashboard", icon: <LayoutDashboard size={20} />, label: "Dashboard" },
    { href: "/dashboard/attendance", icon: <Clock size={20} />, label: "Attendance" },
    { href: "/dashboard/leaves", icon: <Calendar size={20} />, label: "Leave Requests" },
    { href: "/dashboard/profile", icon: <Settings size={20} />, label: "Profile" },
  ];

  const adminLinks = [
    { href: "/admin", icon: <LayoutDashboard size={20} />, label: "Admin Dashboard" },
    { href: "/admin/employees", icon: <Users size={20} />, label: "Employees" },
    { href: "/admin/attendance", icon: <Clock size={20} />, label: "Attendance" },
    { href: "/admin/leaves", icon: <Calendar size={20} />, label: "Leave Queue" },
  ];

  const links = role === "Admin" ? adminLinks : employeeLinks;

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <div className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col gap-2 shrink-0 h-screen sticky top-0 overflow-y-auto shadow-sm">
      <div className="font-bold text-2xl text-primary mb-8 px-2 tracking-tight">
        Dayflow
      </div>
      
      <div className="flex-1 flex flex-col gap-1">
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                isActive 
                  ? "bg-indigo-50 text-primary" 
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {link.icon}
              {link.label}
            </Link>
          );
        })}
      </div>

      <button 
        onClick={handleLogout} 
        className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-200 mt-auto text-left w-full cursor-pointer"
      >
        <LogOut size={20} />
        Logout
      </button>
    </div>
  );
}
