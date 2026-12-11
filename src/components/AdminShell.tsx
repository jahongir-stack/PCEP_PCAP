"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileQuestion,
  PenSquare,
  UploadCloud,
  Sliders,
  Users,
  Settings,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { cn } from "@/lib/utils";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/questions", label: "Questions", icon: FileQuestion },
  { href: "/admin/questions/editor", label: "Question Editor", icon: PenSquare },
  { href: "/admin/import-export", label: "Import / Export", icon: UploadCloud },
  { href: "/admin/config", label: "Exam Config", icon: Sliders },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/settings", label: "Global Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (data.user?.role !== "ADMIN") {
          router.push("/dashboard");
          return;
        }
        setAuthorized(true);
        setChecking(false);
      })
      .catch(() => {
        router.push("/login");
      });
  }, [router]);

  if (checking || !authorized) {
    return (
      <div className="min-h-screen bg-[#0B0F19]">
        <Navbar />
        <div className="flex h-64 items-center justify-center text-gray-400">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Verifying administrator access...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        <aside className="w-full border-b border-white/[0.08] bg-[#111827]/60 p-4 lg:min-h-[calc(100vh-4rem)] lg:w-64 lg:border-b-0 lg:border-r">
          <div className="mb-4 flex items-center gap-2 px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#FFD43B]">
            <ShieldCheck className="h-4 w-4" />
            Admin Console
          </div>
          <nav className="flex flex-row flex-wrap gap-1 lg:flex-col">
            {ADMIN_LINKS.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                    active
                      ? "bg-[#3776AB]/25 text-white border border-[#3776AB]/40"
                      : "text-gray-400 hover:bg-white/[0.04] hover:text-gray-100"
                  )}
                >
                  <item.icon className="h-4 w-4 text-[#60A5FA]" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 p-5 sm:p-8 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
