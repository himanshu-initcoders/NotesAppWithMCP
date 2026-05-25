"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Feather,
  LayoutDashboard,
  Plus,
  Search,
  Bot,
  Plug,
  LogOut,
  Menu,
  X,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import CreateNoteModal from "@/components/notes/CreateNoteModal";

interface SidebarProps {
  user: { name?: string | null; email?: string | null };
}

const NAV = [
  { href: "/dashboard", label: "Notes", icon: LayoutDashboard },
  { href: "/dashboard/search", label: "Search", icon: Search },
  { href: "/dashboard/ai", label: "AI Assistant", icon: Bot },
  { href: "/dashboard/connect", label: "Connect", icon: Plug },
];

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const sidebar = (
    <div className="flex flex-col h-full bg-ink-900 text-parchment-100 w-64 shrink-0">
      {/* Logo */}
      <div className="p-6 border-b border-ink-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-parchment-200 flex items-center justify-center">
            <Feather className="w-5 h-5 text-ink-900" />
          </div>
          <span className="text-xl font-display font-bold tracking-wide">
            Inkwell
          </span>
        </div>
      </div>

      {/* New note */}
      <div className="p-4">
        <button
          onClick={() => setCreateOpen(true)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-parchment-200 text-ink-900 font-medium hover:bg-parchment-100 transition-all btn-shine shadow-paper"
        >
          <Plus className="w-4 h-4" />
          New Note
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                active
                  ? "bg-ink-700 text-parchment-100"
                  : "text-ink-300 hover:bg-ink-800 hover:text-parchment-200"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User area */}
      <div className="p-4 border-t border-ink-700">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-ink-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-parchment-300" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-parchment-200 truncate">
              {user.name}
            </p>
            <p className="text-xs text-ink-400 truncate">{user.email}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-ink-400 hover:text-red-400 hover:bg-ink-800 transition-all"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <div className="hidden md:flex shrink-0">{sidebar}</div>

      {/* Mobile toggle */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 w-10 h-10 rounded-xl bg-ink-800 text-parchment-200 flex items-center justify-center shadow-paper-lg"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 bg-black/40 z-40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="md:hidden fixed left-0 top-0 bottom-0 z-50 flex">
            {sidebar}
          </div>
        </>
      )}

      <CreateNoteModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
