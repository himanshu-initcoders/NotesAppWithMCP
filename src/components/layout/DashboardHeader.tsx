"use client";

import { useMemo } from "react";

interface Props {
  userName: string;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardHeader({ userName }: Props) {
  const greeting = useMemo(getGreeting, []);
  const firstName = userName.split(" ")[0];

  return (
    <div className="mb-8 animate-fade-in">
      <h1 className="text-3xl lg:text-4xl font-display font-bold text-ink-900">
        {greeting},{" "}
        <span className="text-ink-600 italic">{firstName}</span>
      </h1>
      <p className="text-ink-500 mt-1 text-sm">
        {new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
    </div>
  );
}
