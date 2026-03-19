"use client";

import { BookOpen, Building2, TrendingUp, Users } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type { Institute, Plan, PaginatedResponse, User } from "@/lib/types";

interface Stats {
  totalPlans: number;
  activePlans: number;
  totalInstitutes: number;
  activeInstitutes: number;
  totalUsers: number;
  activeUsers: number;
}

const statCards = (stats: Stats) => [
  {
    label: "Total Plans",
    value: stats.totalPlans,
    sub: `${stats.activePlans} active`,
    icon: BookOpen,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    label: "Institutes",
    value: stats.totalInstitutes,
    sub: `${stats.activeInstitutes} active`,
    icon: Building2,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    label: "Users",
    value: stats.totalUsers,
    sub: `${stats.activeUsers} active`,
    icon: Users,
    color: "bg-blue-50 text-blue-600",
  },
  {
    label: "Growth",
    value: "+12%",
    sub: "vs last month",
    icon: TrendingUp,
    color: "bg-purple-50 text-purple-600",
  },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [plans, institutes, users] = await Promise.all([
          api.get<PaginatedResponse<Plan>>("/api/plans?limit=100"),
          api.get<PaginatedResponse<Institute>>("/api/institutes?limit=100"),
          api.get<PaginatedResponse<User>>("/api/users?limit=100"),
        ]);
        setStats({
          totalPlans: plans.total,
          activePlans: plans.items.filter((p) => p.is_active).length,
          totalInstitutes: institutes.total,
          activeInstitutes: institutes.items.filter((i) => i.is_active).length,
          totalUsers: users.total,
          activeUsers: users.items.filter((u) => u.is_active).length,
        });
      } catch {
        setStats({
          totalPlans: 0,
          activePlans: 0,
          totalInstitutes: 0,
          activeInstitutes: 0,
          totalUsers: 0,
          activeUsers: 0,
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div>
      <Header title="Dashboard" />
      <div className="p-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
          </div>
        ) : (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {stats &&
                statCards(stats).map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">{card.label}</p>
                        <p className="mt-1 text-3xl font-bold text-gray-900">
                          {card.value}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">{card.sub}</p>
                      </div>
                      <div
                        className={[
                          "flex h-12 w-12 items-center justify-center rounded-xl",
                          card.color,
                        ].join(" ")}
                      >
                        <card.icon className="h-6 w-6" />
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {/* Welcome message */}
            <div className="mt-8 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white shadow-lg">
              <h2 className="text-xl font-semibold">Welcome to InstAdmin</h2>
              <p className="mt-2 text-indigo-100 text-sm">
                Manage your institute plans, organisations, and users from this
                dashboard. Use the sidebar to navigate between sections.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
