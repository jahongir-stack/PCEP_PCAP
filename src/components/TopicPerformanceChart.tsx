"use client";

import React from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/lib/i18n";
import { localizeTopic } from "@/lib/localize-question";

export interface TopicStat {
  topic: string;
  total: number;
  correct: number;
  percentage: number;
}

export function TopicPerformanceChart({ data }: { data: TopicStat[] }) {
  const { lang, t } = useLanguage();

  if (!data || data.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-6 text-center">
        {t.noTopicData}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {data.map((item, idx) => {
        const barColor =
          item.percentage >= 70
            ? "from-emerald-500 to-emerald-400"
            : item.percentage >= 50
              ? "from-[#FFD43B] to-amber-400"
              : "from-red-500 to-rose-400";

        return (
          <div key={item.topic} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-gray-200">
                {localizeTopic(item.topic, lang)}
              </span>
              <span className="text-xs font-mono text-gray-400">
                {item.correct}/{item.total} ({item.percentage}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${item.percentage}%` }}
                transition={{ duration: 0.6, delay: idx * 0.05 }}
                className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
