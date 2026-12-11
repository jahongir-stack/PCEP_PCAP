"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Terminal,
  LayoutDashboard,
  History,
  Menu,
  X,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage, type Lang } from "@/lib/i18n";

const LANG_OPTIONS: Array<{ code: Lang; label: string }> = [
  { code: "uz", label: "UZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
];

export function Navbar({
  siteTitle = "PYTHON CERTIFICATION MOCK EXAM",
}: {
  siteTitle?: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const navLinks = [
    { href: "/exam/pcep", label: t.navPcep },
    { href: "/exam/pcap", label: t.navPcap },
    { href: "/dashboard", label: t.navDashboard, icon: LayoutDashboard },
    { href: "/history", label: t.navHistory, icon: History },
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
              {t.navSubtitle}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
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
                    "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-[#3776AB]/20 text-[#60A5FA] ring-1 ring-[#3776AB]/40"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  {link.icon && <link.icon className="h-4 w-4" />}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* 3-Language Switcher: UZ / RU / EN */}
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-1">
            <Globe className="ml-1.5 h-3.5 w-3.5 text-gray-400 hidden sm:block" />
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-bold transition-colors",
                  lang === opt.code
                    ? "bg-[#3776AB] text-white shadow-sm"
                    : "text-gray-400 hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden rounded-lg p-2 text-gray-300 hover:bg-white/10"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0B0F19] px-4 py-3 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-200 hover:bg-white/5"
            >
              {link.icon && <link.icon className="h-4 w-4" />}
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
