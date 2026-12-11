"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Code2,
  ShieldCheck,
  Sparkles,
  BarChart3,
  History,
  User as UserIcon,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";

interface PublicData {
  settings: { websiteTitle: string };
  configs: Array<{
    examType: "PCEP" | "PCAP";
    questionCount: number;
    durationMinutes: number;
    passingScore: number;
  }>;
  questionCounts: { PCEP: number; PCAP: number };
}

export default function LandingPage() {
  const [data, setData] = useState<PublicData | null>(null);
  const [userStats, setUserStats] = useState<{
    totalCompleted: number;
    bestScore: number;
    passRate: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/settings/public", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch(() => {});

    fetch("/api/user/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.stats) setUserStats(d.stats);
      })
      .catch(() => {});
  }, []);

  const pcepCfg = data?.configs?.find((c) => c.examType === "PCEP");
  const pcapCfg = data?.configs?.find((c) => c.examType === "PCAP");

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0B0F19]">
      {/* Ambient Background Glows & Grid */}
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern bg-[size:48px_48px] opacity-60" />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-[#3776AB]/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-96 w-96 rounded-full bg-[#FFD43B]/10 blur-[130px]" />

      <Navbar siteTitle={data?.settings?.websiteTitle || "PYTHON CERTIFICATION MOCK EXAM"} />

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col justify-center px-4 py-14 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#3776AB]/30 bg-[#3776AB]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#60A5FA] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#FFD43B]" />
            Official-Grade Certification Simulator
          </div>

          <h1 className="bg-gradient-to-b from-white via-white to-gray-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl lg:text-6xl">
            PYTHON CERTIFICATION MOCK EXAM
          </h1>

          <p className="mt-5 text-lg text-gray-400 sm:text-xl">
            Prepare for your Python certification with realistic exam simulations.
          </p>
        </motion.div>

        {/* Exactly Two Main Exam Cards */}
        <div className="mx-auto mt-12 grid w-full max-w-5xl grid-cols-1 gap-7 md:grid-cols-2">
          {/* CARD 1: PCEP */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ y: -4 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#111827]/90 p-8 shadow-2xl backdrop-blur-xl transition-all hover:border-[#3776AB]/60 hover:shadow-[#3776AB]/15"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3776AB] via-[#4B8BBE] to-[#FFD43B]" />

            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg bg-[#3776AB]/20 px-3 py-1 text-xs font-bold tracking-wider text-[#60A5FA] ring-1 ring-[#3776AB]/40">
                  <Code2 className="h-4 w-4" />
                  PCEP
                </span>
                <span className="text-xs font-mono text-gray-400">
                  {pcepCfg?.questionCount ?? 30} Questions &bull; {pcepCfg?.durationMinutes ?? 40} Min
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-bold text-white">
                Certified Entry-Level Python Programmer
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-gray-400">
                Test your Python fundamentals, data types, functions, control flow, and
                programming knowledge.
              </p>

              <div className="mt-6 flex flex-wrap gap-2 text-xs text-gray-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                  Passing: {pcepCfg?.passingScore ?? 70}%
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                  Pool: {data?.questionCounts?.PCEP ?? 0} Questions
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                  Proctored Fullscreen
                </span>
              </div>
            </div>

            <Link
              href="/exam/pcep"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#3776AB] to-[#2B5D88] px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#3776AB]/25 transition-all hover:brightness-110"
            >
              START PCEP EXAM
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>

          {/* CARD 2: PCAP */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ y: -4 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#111827]/90 p-8 shadow-2xl backdrop-blur-xl transition-all hover:border-[#FFD43B]/50 hover:shadow-[#FFD43B]/10"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#FFD43B] via-[#FFE873] to-[#3776AB]" />

            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg bg-[#FFD43B]/15 px-3 py-1 text-xs font-bold tracking-wider text-[#FFD43B] ring-1 ring-[#FFD43B]/30">
                  <Award className="h-4 w-4" />
                  PCAP
                </span>
                <span className="text-xs font-mono text-gray-400">
                  {pcapCfg?.questionCount ?? 40} Questions &bull; {pcapCfg?.durationMinutes ?? 65} Min
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-bold text-white">
                Certified Associate Python Programmer
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-gray-400">
                Master object-oriented programming, modules, exceptions, advanced Python
                concepts, and practical programming.
              </p>

              <div className="mt-6 flex flex-wrap gap-2 text-xs text-gray-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                  Passing: {pcapCfg?.passingScore ?? 70}%
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                  Pool: {data?.questionCounts?.PCAP ?? 0} Questions
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                  Proctored Fullscreen
                </span>
              </div>
            </div>

            <Link
              href="/exam/pcap"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD43B] to-[#EAB308] px-6 py-3.5 text-sm font-bold tracking-wide text-[#0B0F19] shadow-lg shadow-[#FFD43B]/20 transition-all hover:brightness-105"
            >
              START PCAP EXAM
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>
        </div>

        {/* Authenticated Quick Stats / Quick Links Bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mx-auto mt-10 flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#111827]/70 px-6 py-4 backdrop-blur-md"
        >
          {userStats ? (
            <>
              <div className="flex flex-wrap items-center gap-6 text-sm">
                <div className="flex items-center gap-2 text-gray-300">
                  <BarChart3 className="h-4 w-4 text-[#4B8BBE]" />
                  <span>Completed:</span>
                  <strong className="text-white">{userStats.totalCompleted}</strong>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <Award className="h-4 w-4 text-[#FFD43B]" />
                  <span>Best Score:</span>
                  <strong className="text-white">{userStats.bestScore}%</strong>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Pass Rate:</span>
                  <strong className="text-white">{userStats.passRate}%</strong>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  Open Dashboard
                </Link>
                <Link
                  href="/history"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:text-white transition-colors"
                >
                  <History className="h-3.5 w-3.5" />
                  Exam History
                </Link>
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:text-white transition-colors"
                >
                  <UserIcon className="h-3.5 w-3.5" />
                  Profile
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 text-sm text-gray-400">
                <ShieldCheck className="h-5 w-5 text-[#4B8BBE]" />
                <span>
                  Cryptographically randomized questions, server-validated timer, and full post-exam analysis.
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="rounded-lg border border-white/10 px-4 py-1.5 text-xs font-semibold text-gray-200 hover:bg-white/5 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-[#3776AB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#4B8BBE] transition-colors"
                >
                  Create Account
                </Link>
              </div>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}
