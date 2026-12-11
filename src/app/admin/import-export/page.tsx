"use client";

import React, { useState } from "react";
import {
  UploadCloud,
  Download,
  FileJson,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface ImportResult {
  totalDetected: number;
  importedCount: number;
  duplicateCount: number;
  failedCount: number;
  errors: Array<{ row: number; reason: string }>;
}

export default function AdminImportExportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [rawJsonText, setRawJsonText] = useState("");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");

  async function handleFileImport(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setResult(null);
    setImporting(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error during upload.");
    }
    setImporting(false);
  }

  async function handlePasteImport() {
    if (!rawJsonText.trim()) return;
    setError("");
    setResult(null);
    setImporting(true);

    try {
      const parsed = JSON.parse(rawJsonText);
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Invalid JSON syntax. Please check your JSON structure.");
    }
    setImporting(false);
  }

  return (
    <AdminShell>
      <div className="max-w-5xl space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Bulk Question Import &amp; Export</h1>
          <p className="mt-1 text-sm text-gray-400">
            Upload 100, 500, or more PCEP &amp; PCAP questions via JSON, CSV, or Excel (.xlsx). Every row is validated and duplicates are flagged.
          </p>
        </div>

        {/* Download Template & Bulk Export */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
          <h2 className="text-base font-bold text-white">Templates &amp; Exports</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="/api/admin/questions/export?template=true"
              className="inline-flex items-center gap-2 rounded-xl border border-[#FFD43B]/40 bg-[#FFD43B]/10 px-4 py-2.5 text-xs font-bold text-[#FFD43B] hover:bg-[#FFD43B]/20"
            >
              <FileJson className="h-4 w-4" />
              Download JSON Import Template
            </a>
            <a
              href="/api/admin/questions/export?format=json"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B0F19] px-4 py-2.5 text-xs font-semibold text-gray-200 hover:bg-white/5"
            >
              <Download className="h-4 w-4 text-[#60A5FA]" />
              Export All (JSON)
            </a>
            <a
              href="/api/admin/questions/export?format=csv"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B0F19] px-4 py-2.5 text-xs font-semibold text-gray-200 hover:bg-white/5"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              Export All (CSV)
            </a>
            <a
              href="/api/admin/questions/export?format=xlsx"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B0F19] px-4 py-2.5 text-xs font-semibold text-gray-200 hover:bg-white/5"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              Export All (XLSX)
            </a>
          </div>
        </div>

        {/* File Upload Form */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleFileImport}
            className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-white">Upload File (JSON / CSV / XLSX)</h2>
            <p className="text-xs text-gray-400">
              For CSV/XLSX, include columns: <code className="text-gray-300">exam</code>,{" "}
              <code className="text-gray-300">topic</code>,{" "}
              <code className="text-gray-300">difficulty</code>,{" "}
              <code className="text-gray-300">type</code>,{" "}
              <code className="text-gray-300">question</code>,{" "}
              <code className="text-gray-300">code</code>,{" "}
              <code className="text-gray-300">optionA..optionE</code>,{" "}
              <code className="text-gray-300">correct_answers</code>,{" "}
              <code className="text-gray-300">explanation</code>.
            </p>
            <input
              type="file"
              accept=".json,.csv,.xlsx,.xls"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full rounded-xl border border-dashed border-white/20 bg-[#0B0F19] p-4 text-xs text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-[#3776AB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            <button
              type="submit"
              disabled={!file || importing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3776AB] py-2.5 text-sm font-bold text-white hover:bg-[#4B8BBE] disabled:opacity-50"
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              Import Uploaded File
            </button>
          </form>

          {/* Direct JSON Paste */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Paste JSON Array Directly</h2>
            <textarea
              rows={7}
              value={rawJsonText}
              onChange={(e) => setRawJsonText(e.target.value)}
              placeholder='[{"exam":"PCAP","topic":"OOP","difficulty":"Medium","type":"single_choice","question":"...","options":[...],"correct_answers":["B"],"explanation":"..."}]'
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] p-3 font-mono text-xs text-white focus:border-[#3776AB] focus:outline-none"
            />
            <button
              type="button"
              onClick={handlePasteImport}
              disabled={!rawJsonText.trim() || importing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#3776AB] bg-[#3776AB]/20 py-2.5 text-sm font-bold text-[#60A5FA] hover:bg-[#3776AB] hover:text-white disabled:opacity-50"
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              Import Pasted JSON
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 space-y-4">
            <div className="flex items-center gap-2 text-lg font-bold text-white">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              Import Report
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-4">
                <p className="text-xs text-gray-400">Total Detected</p>
                <p className="text-2xl font-bold text-white">{result.totalDetected}</p>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <p className="text-xs text-emerald-300">Successfully Imported</p>
                <p className="text-2xl font-bold text-emerald-400">{result.importedCount}</p>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <p className="text-xs text-amber-300">Duplicate Questions</p>
                <p className="text-2xl font-bold text-amber-400">{result.duplicateCount}</p>
              </div>
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                <p className="text-xs text-red-300">Failed Validation</p>
                <p className="text-2xl font-bold text-red-400">{result.failedCount}</p>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  Row Details ({result.errors.length})
                </h3>
                <div className="max-h-60 overflow-y-auto rounded-xl border border-white/10 bg-[#0B0F19] p-3 space-y-1.5 text-xs">
                  {result.errors.map((e, i) => (
                    <div key={i} className="text-gray-300">
                      <span className="font-mono font-bold text-amber-400">Row {e.row}:</span>{" "}
                      {e.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
