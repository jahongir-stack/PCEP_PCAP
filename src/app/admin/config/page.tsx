"use client";

import React, { useEffect, useState } from "react";
import { Save, Loader2, CheckCircle2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface ExamConfigForm {
  examType: "PCEP" | "PCAP";
  questionCount: number;
  durationMinutes: number;
  passingScore: number;
  violationLimit: number;
  allowedFullscreenExits: number;
  allowedTabSwitches: number;
  autoSubmitOnViolation: boolean;
  allowQuestionReview: boolean;
  showExplanationsAfterSubmit: boolean;
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
}

export default function AdminExamConfigPage() {
  const [configs, setConfigs] = useState<Record<"PCEP" | "PCAP", ExamConfigForm>>({
    PCEP: {
      examType: "PCEP",
      questionCount: 30,
      durationMinutes: 40,
      passingScore: 70,
      violationLimit: 3,
      allowedFullscreenExits: 2,
      allowedTabSwitches: 2,
      autoSubmitOnViolation: true,
      allowQuestionReview: true,
      showExplanationsAfterSubmit: true,
      randomizeQuestions: true,
      randomizeOptions: true,
    },
    PCAP: {
      examType: "PCAP",
      questionCount: 40,
      durationMinutes: 65,
      passingScore: 70,
      violationLimit: 3,
      allowedFullscreenExits: 2,
      allowedTabSwitches: 2,
      autoSubmitOnViolation: true,
      allowQuestionReview: true,
      showExplanationsAfterSubmit: true,
      randomizeQuestions: true,
      randomizeOptions: true,
    },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState("");

  useEffect(() => {
    fetch("/api/admin/config", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.configs)) {
          setConfigs((prev) => {
            const next = { ...prev };
            for (const c of d.configs) {
              if (c.examType === "PCEP" || c.examType === "PCAP") {
                next[c.examType as "PCEP" | "PCAP"] = c;
              }
            }
            return next;
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function saveConfig(examType: "PCEP" | "PCAP") {
    setSaving(examType);
    setSavedBanner("");
    const res = await fetch("/api/admin/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(configs[examType]),
    });
    setSaving(null);
    if (res.ok) {
      setSavedBanner(`${examType} configuration saved.`);
    }
  }

  function updateField(examType: "PCEP" | "PCAP", field: keyof ExamConfigForm, val: any) {
    setConfigs((prev) => ({
      ...prev,
      [examType]: {
        ...prev[examType],
        [field]: val,
      },
    }));
  }

  return (
    <AdminShell>
      <div className="max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Exam Configuration</h1>
          <p className="mt-1 text-sm text-gray-400">
            Configure question counts, timers, passing scores, randomization, and proctoring violation policies for PCEP and PCAP.
          </p>
        </div>

        {savedBanner && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {savedBanner}
          </div>
        )}

        {loading ? (
          <div className="py-12 flex justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {(["PCEP", "PCAP"] as const).map((type) => {
              const cfg = configs[type];
              return (
                <div
                  key={type}
                  className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <h2 className="text-xl font-bold text-white">{type} Settings</h2>
                    <span className="rounded bg-[#3776AB]/20 px-2.5 py-0.5 text-xs font-bold text-[#60A5FA]">
                      {type}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Question Count</label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={cfg.questionCount}
                        onChange={(e) => updateField(type, "questionCount", Number(e.target.value))}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Duration (Minutes)</label>
                      <input
                        type="number"
                        min={1}
                        max={300}
                        value={cfg.durationMinutes}
                        onChange={(e) => updateField(type, "durationMinutes", Number(e.target.value))}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Passing Score (%)</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={cfg.passingScore}
                        onChange={(e) => updateField(type, "passingScore", Number(e.target.value))}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Total Violation Limit</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={cfg.violationLimit}
                        onChange={(e) => updateField(type, "violationLimit", Number(e.target.value))}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Allowed Fullscreen Exits</label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={cfg.allowedFullscreenExits}
                        onChange={(e) =>
                          updateField(type, "allowedFullscreenExits", Number(e.target.value))
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Allowed Tab Switches</label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={cfg.allowedTabSwitches}
                        onChange={(e) =>
                          updateField(type, "allowedTabSwitches", Number(e.target.value))
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 text-sm text-gray-300">
                    {[
                      { key: "autoSubmitOnViolation", label: "Auto-submit when violation limit exceeded" },
                      { key: "allowQuestionReview", label: "Enable post-exam question review" },
                      { key: "showExplanationsAfterSubmit", label: "Display explanations after submission" },
                      { key: "randomizeQuestions", label: "Randomize question selection & order" },
                      { key: "randomizeOptions", label: "Shuffle answer options" },
                    ].map((toggle) => (
                      <label key={toggle.key} className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(cfg[toggle.key as keyof ExamConfigForm])}
                          onChange={(e) =>
                            updateField(type, toggle.key as keyof ExamConfigForm, e.target.checked)
                          }
                          className="h-4 w-4 rounded border-gray-600 bg-gray-800"
                        />
                        <span>{toggle.label}</span>
                      </label>
                    ))}
                  </div>

                  <button
                    onClick={() => saveConfig(type)}
                    disabled={saving === type}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3776AB] py-2.5 text-sm font-bold text-white hover:bg-[#4B8BBE] disabled:opacity-60"
                  >
                    {saving === type ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save {type} Configuration
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
