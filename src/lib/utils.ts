import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "…";
}

export const NOTE_COLORS = [
  { id: "default", label: "Default", bg: "bg-parchment-100", border: "border-parchment-300" },
  { id: "rose", label: "Rose", bg: "bg-rose-50", border: "border-rose-200" },
  { id: "amber", label: "Amber", bg: "bg-amber-50", border: "border-amber-200" },
  { id: "emerald", label: "Emerald", bg: "bg-emerald-50", border: "border-emerald-200" },
  { id: "sky", label: "Sky", bg: "bg-sky-50", border: "border-sky-200" },
  { id: "violet", label: "Violet", bg: "bg-violet-50", border: "border-violet-200" },
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number]["id"];

export function getNoteColorClasses(color: string | null | undefined) {
  const found = NOTE_COLORS.find((c) => c.id === color);
  return found ?? NOTE_COLORS[0];
}
