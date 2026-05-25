"use client";

import { useState, useCallback } from "react";
import { Search, X, SortDesc } from "lucide-react";
import type { Note } from "@/types";
import NoteCard from "./NoteCard";
import EmptyState from "./EmptyState";

interface Props {
  initialNotes: Note[];
}

type SortOption = "updated" | "created" | "title";

export default function NotesGrid({ initialNotes }: Props) {
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [sort, setSort] = useState<SortOption>("updated");

  const handleSearch = useCallback(async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setNotes(initialNotes);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/notes?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setNotes(data.notes ?? []);
    } finally {
      setSearching(false);
    }
  }, [initialNotes]);

  const handleNoteDeleted = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleNoteUpdated = (updated: Note) => {
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  };

  const sorted = [...notes].sort((a, b) => {
    if (sort === "title") return a.title.localeCompare(b.title);
    if (sort === "created")
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const pinned = sorted.filter((n) => n.isPinned);
  const unpinned = sorted.filter((n) => !n.isPinned);

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search your notes…"
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-parchment-300 bg-white/70 text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-100 transition-all outline-none"
          />
          {query && (
            <button
              onClick={() => handleSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sort */}
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="appearance-none pl-3 pr-8 py-3 rounded-xl border border-parchment-300 bg-white/70 text-ink-700 text-sm focus:border-ink-500 outline-none cursor-pointer"
          >
            <option value="updated">Last updated</option>
            <option value="created">Date created</option>
            <option value="title">Title A–Z</option>
          </select>
          <SortDesc className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400 pointer-events-none" />
        </div>
      </div>

      {/* Results info */}
      {query && (
        <p className="text-sm text-ink-500 mb-4">
          {searching ? "Searching…" : `${notes.length} result${notes.length !== 1 ? "s" : ""} for "${query}"`}
        </p>
      )}

      {/* Empty state */}
      {notes.length === 0 && !searching && (
        <EmptyState hasQuery={!!query} />
      )}

      {/* Pinned section */}
      {pinned.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-ink-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
            Pinned
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {pinned.map((note, i) => (
              <NoteCard
                key={note.id}
                note={note}
                index={i}
                onDeleted={handleNoteDeleted}
                onUpdated={handleNoteUpdated}
              />
            ))}
          </div>
        </section>
      )}

      {/* All notes */}
      {unpinned.length > 0 && (
        <section>
          {pinned.length > 0 && (
            <h2 className="text-xs font-semibold text-ink-500 uppercase tracking-widest mb-3">
              All Notes
            </h2>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {unpinned.map((note, i) => (
              <NoteCard
                key={note.id}
                note={note}
                index={i}
                onDeleted={handleNoteDeleted}
                onUpdated={handleNoteUpdated}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
