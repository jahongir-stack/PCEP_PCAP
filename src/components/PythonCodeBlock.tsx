"use client";

import React, { useState } from "react";
import { Check, Copy, Code2 } from "lucide-react";

const KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "assert", "async", "await",
  "break", "class", "continue", "def", "del", "elif", "else", "except",
  "finally", "for", "from", "global", "if", "import", "in", "is",
  "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try",
  "while", "with", "yield",
]);

const BUILTINS = new Set([
  "abs", "all", "any", "bin", "bool", "chr", "dict", "dir", "divmod",
  "enumerate", "eval", "filter", "float", "format", "frozenset", "getattr",
  "hasattr", "hash", "hex", "id", "input", "int", "isinstance", "issubclass",
  "iter", "len", "list", "map", "max", "min", "next", "object", "oct",
  "open", "ord", "pow", "print", "range", "repr", "reversed", "round",
  "set", "setattr", "slice", "sorted", "str", "sum", "super", "tuple",
  "type", "vars", "zip", "Exception", "ValueError", "TypeError", "KeyError",
  "IndexError", "ZeroDivisionError", "AttributeError", "RuntimeError",
]);

function highlightLine(line: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex =
    /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[A-Za-z_]\w*)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/gm;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }

    const full = match[0];
    if (match[1]) {
      tokens.push(
        <span key={keyIdx++} className="text-gray-500 italic">
          {full}
        </span>
      );
    } else if (match[2]) {
      tokens.push(
        <span key={keyIdx++} className="text-emerald-400">
          {full}
        </span>
      );
    } else if (match[3]) {
      tokens.push(
        <span key={keyIdx++} className="text-[#FFD43B]">
          {full}
        </span>
      );
    } else if (match[4]) {
      tokens.push(
        <span key={keyIdx++} className="text-amber-300">
          {full}
        </span>
      );
    } else if (match[5]) {
      if (KEYWORDS.has(full)) {
        tokens.push(
          <span key={keyIdx++} className="text-purple-400 font-semibold">
            {full}
          </span>
        );
      } else if (BUILTINS.has(full)) {
        tokens.push(
          <span key={keyIdx++} className="text-sky-400">
            {full}
          </span>
        );
      } else {
        tokens.push(
          <span key={keyIdx++} className="text-gray-100">
            {full}
          </span>
        );
      }
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }

  return tokens.length > 0 ? tokens : [" "];
}

export function PythonCodeBlock({
  code,
  showCopy = false,
}: {
  code: string;
  showCopy?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\r\n/g, "\n").split("\n");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#070A12] shadow-inner">
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.02] px-4 py-2">
        <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
          <Code2 className="h-3.5 w-3.5 text-[#4B8BBE]" />
          <span>Python 3</span>
        </div>
        {showCopy && (
          <button
            type="button"
            onClick={copyCode}
            className="flex items-center gap-1 rounded px-2 py-0.5 text-xs text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Copy
              </>
            )}
          </button>
        )}
      </div>
      <div className="overflow-x-auto p-4 font-mono text-[13px] leading-6">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-white/[0.02]">
                <td className="select-none pr-4 text-right text-xs text-gray-600 w-8 align-top">
                  {idx + 1}
                </td>
                <td className="whitespace-pre text-gray-100">{highlightLine(line)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
