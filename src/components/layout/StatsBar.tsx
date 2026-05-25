import { BookOpen, Pin, Sparkles } from "lucide-react";
import type { NoteStats } from "@/types";

interface Props {
  stats: NoteStats;
}

const items = [
  { label: "Total Notes", key: "total" as const, icon: BookOpen, color: "text-ink-600" },
  { label: "Pinned", key: "pinned" as const, icon: Pin, color: "text-amber-600" },
  { label: "This Week", key: "thisWeek" as const, icon: Sparkles, color: "text-sage-600" },
];

export default function StatsBar({ stats }: Props) {
  return (
    <div className="grid grid-cols-3 gap-4 mb-8 animate-slide-up">
      {items.map(({ label, key, icon: Icon, color }, i) => (
        <div
          key={key}
          className={`bg-white/70 backdrop-blur-sm rounded-2xl border border-parchment-200 p-4 shadow-paper stagger-${i + 1} animate-slide-up`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Icon className={`w-4 h-4 ${color}`} />
            <span className="text-xs text-ink-500 font-medium">{label}</span>
          </div>
          <p className="text-2xl font-display font-bold text-ink-800">
            {stats[key]}
          </p>
        </div>
      ))}
    </div>
  );
}
