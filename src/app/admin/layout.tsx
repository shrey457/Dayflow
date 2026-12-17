"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import TopNav from "@/components/TopNav";
import type { UserProfile } from "@/types/hrms";

const adminTabs = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/employees", label: "Directory" },
  { href: "/admin/attendance", label: "Today's Attendance" },
  { href: "/admin/leaves", label: "Leave Queue" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then((data) => {
        if (data.user.role !== "Admin") {
          router.push("/dashboard");
        } else {
          setUser(data.user);
        }
      })
      .catch(() => {
        router.push("/login");
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#09090b] text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }
  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] flex flex-col">
      <TopNav user={user} />
      <div className="border-b border-slate-200/80 dark:border-zinc-800/80 bg-white dark:bg-[#111113]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
          {adminTabs.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`px-3.5 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  active
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400"
                    : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
