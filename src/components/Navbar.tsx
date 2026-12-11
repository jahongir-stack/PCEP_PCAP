"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Terminal,
  LayoutDashboard,
  History,
  ShieldCheck,
  User as UserIcon,
  LogOut,
  LogIn,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavUser {
  id: string;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
}

export function Navbar({
  siteTitle = "PYTHON CERTIFICATION MOCK EXAM",
}: {
  siteTitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) {
          setUser(data.user ?? null);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    { href: "/exam/pcep", label: "PCEP" },
    { href: "/exam/pcap", label: "PCAP" },
    ...(user
      ? [
          { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
          { href: "/history", label: "History", icon: History },
        ]
      : []),
    ...(user?.role === "ADMIN"
      ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0F19]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#3776AB] to-[#24537B] shadow-lg shadow-[#3776AB]/20 ring-1 ring-white/15">
            <Terminal className="h-5 w-5 text-[#FFD43B]" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-white group-hover:text-[#FFD43B] transition-colors">
              {siteTitle}
            </span>
            <span className="text-[11px] font-medium text-gray-400">
              PCEP &amp; PCAP Simulator
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                  active
                    ? "bg-white/[0.08] text-white shadow-sm"
                    : "text-gray-400 hover:bg-white/[0.04] hover:text-gray-100"
                )}
              >
                {link.icon && <link.icon className="h-4 w-4 text-[#4B8BBE]" />}
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {!loaded ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-white/5" />
          ) : user ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-sm font-medium text-gray-200 hover:border-[#3776AB]/60 transition-colors"
              >
                <UserIcon className="h-4 w-4 text-[#FFD43B]" />
                <span>{user.username}</span>
                {user.role === "ADMIN" && (
                  <span className="rounded bg-[#3776AB]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#60A5FA]">
                    ADMIN
                  </span>
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-sm font-medium text-gray-300 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-300 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
              >
                <LogIn className="h-4 w-4" />
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-gradient-to-r from-[#3776AB] to-[#2B5D88] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#3776AB]/25 hover:brightness-110 transition-all"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden rounded-lg p-2 text-gray-300 hover:bg-white/5"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0B0F19] px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-gray-200 hover:bg-white/5"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-white/[0.08] flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-gray-200 hover:bg-white/5"
                >
                  Profile ({user.username})
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="text-left rounded-lg px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-gray-200 hover:bg-white/5"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-[#3776AB] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
