"use client";

import {
  BookMarked,
  BookOpen,
  BookOpenCheck,
  BookText,
  Building2,
  ClipboardCheck,
  LayoutList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  Tag,
  UserCog,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearAuth, getRefreshToken } from "@/lib/auth";
import { api } from "@/lib/api";

const nav = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/plans", icon: BookOpen, label: "Plans" },
  { href: "/institutes", icon: Building2, label: "Institutes" },
  { href: "/users", icon: Users, label: "Users" },
  { href: "/staff-profiles", icon: UserCog, label: "Staff Profiles" },
  { href: "/students", icon: GraduationCap, label: "Students" },
  { href: "/courses", icon: BookOpenCheck, label: "Courses" },
  { href: "/specializations", icon: Tag, label: "Specializations" },
  { href: "/batches", icon: GraduationCap, label: "Batches" },
  { href: "/course-structure", icon: LayoutList, label: "Course Structure" },
  { href: "/division-subjects", icon: BookOpenCheck, label: "Division Subjects" },
  { href: "/subjects", icon: BookMarked, label: "Subjects" },
  { href: "/syllabus", icon: BookText, label: "Syllabus" },
  { href: "/enrollments", icon: ClipboardCheck, label: "Enrollments" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      // Fire-and-forget — revoke session on server; don't block UI on failure
      api.post("/api/auth/logout", { refresh_token: refreshToken }).catch(() => undefined);
    }
    clearAuth();
    router.push("/login");
  }

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-gray-100 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
          <Building2 className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold text-gray-900">InstAdmin</span>
      </div>

      {/* Role badge */}
      <div className="px-4 pt-4">
        <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-700/20">
          Super Admin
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
                  ? "bg-indigo-50 text-indigo-700"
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
