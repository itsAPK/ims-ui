"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import FullPageLoading from "@/components/layout/FullPageLoading";
import Sidebar from "@/components/layout/Sidebar";
import { getHomeRoute, getUserRole, isAuthenticated } from "@/lib/auth";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  // Same initial state on server and client so first paint matches (no hydration mismatch).
  const [authState, setAuthState] = useState<"checking" | "authorized">(
    "checking",
  );

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    if (getUserRole() !== "super_admin") {
      router.replace(getHomeRoute());
      return;
    }
    setAuthState("authorized");
  }, [router]);

  if (authState !== "authorized") {
    return <FullPageLoading />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
