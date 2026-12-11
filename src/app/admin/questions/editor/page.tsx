"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Save, Plus, Trash2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { PythonCodeBlock } from "@/components/PythonCodeBlock";

function QuestionEditorForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [examType, setExamType] = useState<"PCEP" | "PCAP">("PCEP");
  const [topic, setTopic] = useState("Basic Concepts");
  const [availableTopics, setAvailableTopics] = useState<{ PCEP: string[]; PCAP: string[] }>({
    PCEP: ["Basic Concepts", "Data Types", "Control Flow", "Data Collections", "Functions", "Exceptions"],
    PCAP: ["Modules and Packages", "Exceptions", "Strings", "OOP", "Miscellaneous"],
  });
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [questionType, setQuestionType] = useState<
    "single_choice" | "multiple_choice" | "true_false" | "code_output" | "fill_in_blank" | "matching"
  >("single_choice");
  const [questionText, setQuestionText] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [options, setOptions] = useState<Array<{ id: string; text: string; matchTarget?: string }>>([
    { id: "A", text: "" },
    { id: "B", text: "" },
    { id: "C", text: "" },
    { id: "D", text: "" },
  ]);
  const [correctAnswers, setCorrectAnswers] = useState<string[]>(["A"]);
  const [fillBlankAnswer, setFillBlankAnswer] = useState("");
  const [explanation, setExplanation] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(Boolean(editId));
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/settings/public", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings?.topics) {
          setAvailableTopics(d.settings.topics);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!editId) return;
    fetch(`/api/admin/questions/${editId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.question) {
          const q = d.question;
          setExamType(q.examType);
          setTopic(q.topic);
          setDifficulty(q.difficulty);
          setQuestionType(q.questionType);
          setQuestionText(q.questionText);
          setCodeSnippet(q.codeSnippet || "");
          setOptions(Array.isArray(q.options) ? q.options : []);
          const corr = Array.isArray(q.correctAnswers) ? q.correctAnswers : [];
          setCorrectAnswers(corr);
          if (q.questionType === "fill_in_blank") {
            setFillBlankAnswer(corr[0] || "");
          }
          setExplanation(q.explanation);
          setIsActive(q.isActive);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [editId]);

  function toggleCorrect(optId: string) {
    if (questionType === "multiple_choice") {
      setCorrectAnswers((prev) =>
        prev.includes(optId) ? prev.filter((x) => x !== optId) : [...prev, optId]
      );
    } else {
      setCorrectAnswers([optId]);
    }
  }

  function addOption() {
    const letters = ["A", "B", "C", "D", "E"];
    const nextLetter = letters[options.length];
    if (!nextLetter) return;
    setOptions([...options, { id: nextLetter, text: "" }]);
  }

  function removeOption(idx: number) {
    const removed = options[idx];
    const next = options.filter((_, i) => i !== idx);
    setOptions(next);
    if (removed) {
      setCorrectAnswers((prev) => prev.filter((x) => x !== removed.id));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setSaving(true);

    const finalCorrect =
      questionType === "fill_in_blank"
        ? fillBlankAnswer
            .split("|")
            .map((s) => s.trim())
            .filter(Boolean)
        : questionType === "matching"
          ? options.map((o) => `${o.id}:${o.matchTarget || ""}`)
          : correctAnswers;

    const payload = {
      examType,
      topic,
      difficulty,
      questionType,
      questionText,
      codeSnippet: codeSnippet.trim() ? codeSnippet : null,
      options: questionType === "fill_in_blank" ? [] : options,
      correctAnswers: finalCorrect,
      explanation,
      isActive,
    };

    const url = editId ? `/api/admin/questions/${editId}` : "/api/admin/questions";
    const method = editId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setErr(data.error || "Failed to save question.");
      return;
    }

    setMsg(editId ? "Question updated successfully." : "Question created successfully.");
    if (!editId) {
      router.push("/admin/questions");
    }
  }

  const topicsForExam = availableTopics[examType] || [];

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {editId ? "Edit Question" : "Create New Question"}
        </h1>
        <p className="text-sm text-gray-400">
          Author certification-grade Python questions with syntax-highlighted code and detailed explanations.
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-gray-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6 sm:p-8 space-y-6"
        >
          {msg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{msg}</span>
            </div>
          )}
          {err && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                Exam
              </label>
              <select
                value={examType}
                onChange={(e) => {
                  const nextExam = e.target.value as "PCEP" | "PCAP";
                  setExamType(nextExam);
                  const firstTopic = availableTopics[nextExam]?.[0];
                  if (firstTopic) setTopic(firstTopic);
                }}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-sm text-white"
              >
                <option value="PCEP">PCEP</option>
                <option value="PCAP">PCAP</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                Topic
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-sm text-white"
              >
                {topicsForExam.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                {!topicsForExam.includes(topic) && <option value={topic}>{topic}</option>}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-sm text-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                Question Type
              </label>
              <select
                value={questionType}
                onChange={(e) => {
                  const nextType = e.target.value as any;
                  setQuestionType(nextType);
                  if (nextType === "true_false") {
                    setOptions([
                      { id: "A", text: "True" },
                      { id: "B", text: "False" },
                    ]);
                    setCorrectAnswers(["A"]);
                  }
                }}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-sm text-white"
              >
                <option value="single_choice">Single Choice</option>
                <option value="multiple_choice">Multiple Choice</option>
                <option value="true_false">True / False</option>
                <option value="code_output">Code Output</option>
                <option value="fill_in_blank">Fill in the Blank</option>
                <option value="matching">Matching</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
              Question Text
            </label>
            <textarea
              required
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="What is the output of the following Python snippet?"
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 text-sm text-white focus:border-[#3776AB] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase text-gray-400">
              Python Code Snippet (Optional)
            </label>
            <textarea
              rows={5}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="class A:&#10;    pass&#10;print(type(A))"
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 font-mono text-sm text-white focus:border-[#3776AB] focus:outline-none"
            />
            {codeSnippet.trim() && <PythonCodeBlock code={codeSnippet} />}
          </div>

          {questionType === "fill_in_blank" ? (
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                Accepted Answer(s) (separate multiple accepted strings with |)
              </label>
              <input
                type="text"
                required
                value={fillBlankAnswer}
                onChange={(e) => setFillBlankAnswer(e.target.value)}
                placeholder="e.g. 42 | 42.0"
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-2.5 font-mono text-sm text-white"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase text-gray-400">
                  Options &amp; Correct Answer(s)
                </label>
                {options.length < 5 && questionType !== "true_false" && (
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#60A5FA] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Option
                  </button>
                )}
              </div>

              {options.map((opt, idx) => {
                const isCorr = correctAnswers.includes(opt.id);
                return (
                  <div key={opt.id} className="flex flex-wrap items-center gap-2.5">
                    {questionType !== "matching" && (
                      <button
                        type="button"
                        onClick={() => toggleCorrect(opt.id)}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                          isCorr
                            ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                            : "border-white/15 bg-[#0B0F19] text-gray-400"
                        }`}
                        title="Toggle correct answer"
                      >
                        {opt.id}
                      </button>
                    )}
                    <input
                      type="text"
                      required
                      value={opt.text}
                      onChange={(e) => {
                        const next = [...options];
                        next[idx] = { ...opt, text: e.target.value };
                        setOptions(next);
                      }}
                      placeholder={`Option ${opt.id} text`}
                      className="flex-1 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-sm font-mono text-white"
                    />
                    {questionType === "matching" && (
                      <input
                        type="text"
                        required
                        value={opt.matchTarget || ""}
                        onChange={(e) => {
                          const next = [...options];
                          next[idx] = { ...opt, matchTarget: e.target.value };
                          setOptions(next);
                        }}
                        placeholder="Matching target"
                        className="flex-1 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-sm font-mono text-white"
                      />
                    )}
                    {options.length > 2 && questionType !== "true_false" && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        className="rounded-lg p-2 text-gray-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
              Detailed Explanation
            </label>
            <textarea
              required
              rows={3}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain why the correct answer is right and why common distractors are wrong."
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 text-sm text-white focus:border-[#3776AB] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-gray-600 bg-gray-800"
            />
            Active in exam question pool
          </label>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#3776AB] to-[#2B5D88] px-6 py-3 text-sm font-bold text-white hover:brightness-110 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Question
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AdminQuestionEditorPage() {
  return (
    <AdminShell>
      <Suspense fallback={<div className="text-gray-400">Loading editor...</div>}>
        <QuestionEditorForm />
      </Suspense>
    </AdminShell>
  );
}
