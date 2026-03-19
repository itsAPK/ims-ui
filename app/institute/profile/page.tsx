"use client";

import { Building2, CalendarClock, Mail, MapPin, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import type { Institute, Plan } from "@/lib/types";

export default function InstituteProfilePage() {
  const [institute, setInstitute] = useState<Institute | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getStoredUser();
    if (!currentUser?.institute_id) { setLoading(false); return; }
    const id = currentUser.institute_id;

    async function load() {
      try {
        const inst = await api.get<Institute>(`/api/institutes/${id}`);
        setInstitute(inst);
        const p = await api.get<Plan>(`/api/plans/${inst.plan_id}`);
        setPlan(p);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const planStarts = institute?.plan_starts_at ? new Date(institute.plan_starts_at) : null;
  const planExpires = institute?.plan_expires_at ? new Date(institute.plan_expires_at) : null;
  const daysLeft = planExpires
    ? Math.ceil((planExpires.getTime() - Date.now()) / 86_400_000)
    : null;
  const expiryVariant =
    daysLeft === null ? "blue" : daysLeft < 0 ? "red" : daysLeft <= 7 ? "red" : daysLeft <= 30 ? "yellow" : "green";

  return (
    <div>
      <Header title="My Institute" />
      <div className="p-6 max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : !institute ? (
          <div className="rounded-2xl bg-amber-50 px-6 py-10 text-center ring-1 ring-amber-200">
            <p className="text-amber-700 font-medium">Your account is not linked to an institute.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Institute identity */}
            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
              <div className="flex items-start gap-5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-600">
                  {institute.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={institute.logo_url} alt={institute.name} className="h-full w-full rounded-2xl object-cover" />
                  ) : (
                    <Building2 className="h-8 w-8 text-white" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-xl font-bold text-gray-900">{institute.name}</h2>
                    <Badge
                      label={institute.is_active ? "Active" : "Inactive"}
                      variant={institute.is_active ? "green" : "gray"}
                    />
                  </div>
                  <p className="mt-0.5 text-sm text-gray-400 font-mono">{institute.slug}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {institute.email && (
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="truncate">{institute.email}</span>
                  </div>
                )}
                {institute.phone && (
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                    <span>{institute.phone}</span>
                  </div>
                )}
                {institute.address && (
                  <div className="flex items-start gap-3 text-sm text-gray-600 sm:col-span-2">
                    <MapPin className="h-4 w-4 shrink-0 text-gray-400 mt-0.5" />
                    <span>{institute.address}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Plan details */}
            {plan && (
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">Subscription Plan</h3>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-lg font-bold text-gray-900">{plan.name}</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Base ₹{Number(plan.base_price).toLocaleString("en-IN")} + ₹{Number(plan.price_per_student).toLocaleString("en-IN")} / student
                    </p>
                  </div>
                  {daysLeft !== null && (
                    <Badge
                      label={daysLeft < 0 ? "Expired" : `${daysLeft}d left`}
                      variant={expiryVariant}
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div className="rounded-xl bg-blue-50 p-4">
                    <p className="text-xs text-blue-600 font-medium">Max Students</p>
                    <p className="mt-1 text-2xl font-bold text-blue-700">{plan.max_students.toLocaleString()}</p>
                  </div>
                  <div className="rounded-xl bg-purple-50 p-4">
                    <p className="text-xs text-purple-600 font-medium">Max Staff</p>
                    <p className="mt-1 text-2xl font-bold text-purple-700">{plan.max_staff.toLocaleString()}</p>
                  </div>
                </div>

                {(planStarts || planExpires) && (
                  <div className="border-t border-gray-100 pt-4 space-y-2">
                    {planStarts && (
                      <div className="flex items-center gap-3 text-sm text-gray-600">
                        <CalendarClock className="h-4 w-4 shrink-0 text-gray-400" />
                        <span>
                          Started{" "}
                          <span className="font-medium text-gray-800">
                            {planStarts.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                          </span>
                        </span>
                      </div>
                    )}
                    {planExpires && (
                      <div className="flex items-center gap-3 text-sm text-gray-600">
                        <CalendarClock className="h-4 w-4 shrink-0 text-gray-400" />
                        <span>
                          {daysLeft !== null && daysLeft < 0 ? "Expired on" : "Expires on"}{" "}
                          <span className="font-medium text-gray-800">
                            {planExpires.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
