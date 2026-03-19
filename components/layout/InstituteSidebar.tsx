"use client";

import { BarChart3, BookMarked, BookOpenCheck, BookText, Building2, CalendarCheck, ClipboardCheck, Clock, GraduationCap, LayoutDashboard, LayoutList, LogOut, Settings, Tag, UserCog, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { clearAuth, getRefreshToken, getStoredUser } from "@/lib/auth";
import type { Institute } from "@/lib/types";

const nav = [
  { href: "/institute/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/institute/users", icon: Users, label: "Users" },
  { href: "/institute/staff", icon: UserCog, label: "Staff Profiles" },
  { href: "/institute/students", icon: GraduationCap, label: "Students" },
  { href: "/institute/courses", icon: BookOpenCheck, label: "Courses" },
  { href: "/institute/specializations", icon: Tag, label: "Specializations" },
  { href: "/institute/batches", icon: GraduationCap, label: "Batches" },
  { href: "/institute/course-structure", icon: LayoutList, label: "Course Structure" },
  { href: "/institute/division-subjects", icon: BookOpenCheck, label: "Division Subjects" },
  { href: "/institute/subjects", icon: BookMarked, label: "Subjects" },
  { href: "/institute/syllabus", icon: BookText, label: "Syllabus" },
  { href: "/institute/enrollments", icon: ClipboardCheck, label: "Enrollments" },
  { href: "/institute/class-schedule", icon: Clock, label: "Class Schedule" },
  { href: "/institute/attendance", icon: CalendarCheck, label: "Attendance" },
  { href: "/institute/attendance-dashboard", icon: BarChart3, label: "Attendance Dashboard" },
  { href: "/institute/settings", icon: Settings, label: "Settings" },
];

export default function InstituteSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [instituteName, setInstituteName] = useState<string>("");

  useEffect(() => {
    const user = getStoredUser();
    if (user?.institute_id) {
      api
        .get<Institute>(`/api/institutes/${user.institute_id}`)
        .then((inst) => setInstituteName(inst.name))
        .catch(() => undefined);
    }
  }, []);

  async function handleLogout() {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      api.post("/api/auth/logout", { refresh_token: refreshToken }).catch(() => undefined);
    }
    clearAuth();
    router.push("/login");
  }

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-gray-100 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600">
          <Building2 className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold text-gray-900 truncate">
          {instituteName || "InstAdmin"}
        </span>
      </div>

      {/* Role badge */}
      <div className="px-4 pt-4">
        <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-700/20">
          Institute Admin
        </span>
      </div>

      {/* Nav links */}
      <nav className="mt-4 flex-1 overflow-y-auto space-y-1 px-3 pb-2">
        {nav.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={[
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
              ].join(" ")}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="border-t border-gray-100 p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
