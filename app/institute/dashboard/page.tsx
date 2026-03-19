"use client";

import { BookOpen, CalendarClock, GraduationCap, Users } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import type { Institute, PaginatedResponse, Plan, User } from "@/lib/types";

interface Stats {
  staff: number;
  students: number;
}

export default function InstituteDashboardPage() {
  const [institute, setInstitute] = useState<Institute | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getStoredUser();
    if (!currentUser?.institute_id) { setLoading(false); return; }
    const id = currentUser.institute_id;

    async function load() {
      try {
        const [inst, users] = await Promise.all([
          api.get<Institute>(`/api/institutes/${id}`),
          api.get<PaginatedResponse<User>>(`/api/users?institute_id=${id}&limit=100`),
        ]);
        setInstitute(inst);
        const p = await api.get<Plan>(`/api/plans/${inst.plan_id}`);
        setPlan(p);
        setStats({
          staff: users.items.filter((u) => u.system_role === "staff").length,
          students: users.items.filter((u) => u.system_role === "student").length,
        });
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const planExpiry = institute?.plan_expires_at ? new Date(institute.plan_expires_at) : null;
  const daysLeft = planExpiry
    ? Math.ceil((planExpiry.getTime() - Date.now()) / 86_400_000)
    : null;
  const expiryVariant =
    daysLeft === null ? "blue" : daysLeft <= 7 ? "red" : daysLeft <= 30 ? "yellow" : "green";

  return (
    <div>
      <Header title="Dashboard" />
      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : !institute ? (
          <div className="rounded-2xl bg-amber-50 px-6 py-10 text-center ring-1 ring-amber-200">
            <p className="text-amber-700 font-medium">
              Your account is not linked to an institute. Contact your administrator.
            </p>
          </div>
        ) : (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Students</p>
                    <p className="mt-1 text-3xl font-bold text-gray-900">{stats?.students ?? 0}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                </div>
                {plan && (
                  <p className="mt-2 text-xs text-gray-400">
                    of {plan.max_students.toLocaleString()} allowed
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Staff</p>
                    <p className="mt-1 text-3xl font-bold text-gray-900">{stats?.staff ?? 0}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                    <Users className="h-6 w-6" />
                  </div>
                </div>
                {plan && (
                  <p className="mt-2 text-xs text-gray-400">
                    of {plan.max_staff.toLocaleString()} allowed
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Current Plan</p>
                    <p className="mt-1 text-xl font-bold text-gray-900">{plan?.name ?? "—"}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <BookOpen className="h-6 w-6" />
                  </div>
                </div>
                <div className="mt-2">
                  <Badge
                    label={institute.is_active ? "Active" : "Inactive"}
                    variant={institute.is_active ? "green" : "gray"}
                  />
                </div>
              </div>
            </div>

            {/* Plan expiry banner */}
            {planExpiry && (
              <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <CalendarClock className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">Plan subscription</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Expires on{" "}
                      {planExpiry.toLocaleDateString("en-IN", {
                        day: "numeric", month: "long", year: "numeric",
                      })}
                    </p>
                  </div>
                  <Badge
                    label={
                      daysLeft === null ? "No expiry" : daysLeft < 0 ? "Expired" : `${daysLeft}d left`
                    }
                    variant={expiryVariant}
                  />
                </div>
              </div>
            )}

            {/* Usage bars */}
            {plan && stats && (
              <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">Plan usage</h3>
                <div className="space-y-4">
                  {[
                    { label: "Students", used: stats.students, max: plan.max_students, color: "bg-blue-500" },
                    { label: "Staff", used: stats.staff, max: plan.max_staff, color: "bg-purple-500" },
                  ].map(({ label, used, max, color }) => {
                    const pct = Math.min((used / max) * 100, 100);
                    return (
                      <div key={label}>
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>{label}</span>
                          <span>{used} / {max}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-100">
                          <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
