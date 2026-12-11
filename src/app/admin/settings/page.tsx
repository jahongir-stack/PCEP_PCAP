"use client";

import React, { useEffect, useState } from "react";
import { Save, Loader2, CheckCircle2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

export default function AdminSettingsPage() {
  const [websiteTitle, setWebsiteTitle] = useState("PYTHON CERTIFICATION MOCK EXAM");
  const [websiteLogo, setWebsiteLogo] = useState("");
  const [theme, setTheme] = useState<"dark" | "midnight">("dark");
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [examReviewEnabled, setExamReviewEnabled] = useState(true);
  const [questionVisibility, setQuestionVisibility] = useState<"ACTIVE_ONLY" | "ALL">("ACTIVE_ONLY");
  const [pcepTopics, setPcepTopics] = useState(
    "Basic Concepts, Data Types, Control Flow, Data Collections, Functions, Exceptions"
  );
  const [pcapTopics, setPcapTopics] = useState(
    "Modules and Packages, Exceptions, Strings, OOP, Miscellaneous"
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          const s = d.settings;
          setWebsiteTitle(s.websiteTitle || "PYTHON CERTIFICATION MOCK EXAM");
          setWebsiteLogo(s.websiteLogo || "");
          setTheme(s.theme === "midnight" ? "midnight" : "dark");
          setRegistrationEnabled(Boolean(s.registrationEnabled));
          setMaintenanceMode(Boolean(s.maintenanceMode));
          setExamReviewEnabled(Boolean(s.examReviewEnabled));
          setQuestionVisibility(s.questionVisibility === "ALL" ? "ALL" : "ACTIVE_ONLY");
          if (s.topics?.PCEP) setPcepTopics(s.topics.PCEP.join(", "));
          if (s.topics?.PCAP) setPcapTopics(s.topics.PCAP.join(", "));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");

    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        websiteTitle,
        websiteLogo: websiteLogo.trim() || null,
        theme,
        registrationEnabled,
        maintenanceMode,
        examReviewEnabled,
        questionVisibility,
        topics: {
          PCEP: pcepTopics.split(",").map((s) => s.trim()).filter(Boolean),
          PCAP: pcapTopics.split(",").map((s) => s.trim()).filter(Boolean),
        },
      }),
    });

    setSaving(false);
    if (res.ok) {
      setSavedMsg("Global platform settings saved.");
    }
  }

  return (
    <AdminShell>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Global Platform Settings</h1>
          <p className="mt-1 text-sm text-gray-400">
            Configure site branding, registration, maintenance mode, and exam topic taxonomies.
          </p>
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </div>
        )}

        {loading ? (
          <div className="py-12 flex justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6 sm:p-8 space-y-5"
          >
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                Website Title
              </label>
              <input
                type="text"
                required
                value={websiteTitle}
                onChange={(e) => setWebsiteTitle(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Logo URL (Optional)
                </label>
                <input
                  type="text"
                  value={websiteLogo}
                  onChange={(e) => setWebsiteLogo(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Theme
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as any)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-2.5 text-sm text-white"
                >
                  <option value="dark">Obsidian Dark (#0B0F19)</option>
                  <option value="midnight">Midnight Slate</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                PCEP Topics (comma-separated)
              </label>
              <input
                type="text"
                value={pcepTopics}
                onChange={(e) => setPcepTopics(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                PCAP Topics (comma-separated)
              </label>
              <input
                type="text"
                value={pcapTopics}
                onChange={(e) => setPcapTopics(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-2.5 text-sm text-white"
              />
            </div>

            <div className="space-y-3 pt-2 text-sm text-gray-300">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={registrationEnabled}
                  onChange={(e) => setRegistrationEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-600 bg-gray-800"
                />
                Allow new user registration
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-600 bg-gray-800"
                />
                Enable maintenance mode (blocks non-admin exam starts)
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={examReviewEnabled}
                  onChange={(e) => setExamReviewEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-600 bg-gray-800"
                />
                Allow detailed question analysis after submission
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#3776AB] px-6 py-3 text-sm font-bold text-white hover:bg-[#4B8BBE] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Global Settings
            </button>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
