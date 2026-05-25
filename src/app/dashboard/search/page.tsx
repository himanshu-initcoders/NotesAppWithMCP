"use client";

import { useState, useRef } from "react";
import { Search, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { formatDate, getNoteColorClasses, truncate } from "@/lib/utils";
import type { Note } from "@/types";
import EditNoteModal from "@/components/notes/EditNoteModal";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/notes?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setNotes(data.notes ?? []);
    } finally {
      setSearching(false);
    }
  };

  const handleAISearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSearched(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query }),
      });
      const data = await res.json();
      setNotes(data.notes ?? []);
      if (data.response) {
        toast.info(data.response, { duration: 6000 });
      }
    } finally {
      setSearching(false);
    }
  };

  const handleNoteUpdated = (updated: Note) => {
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    if (selectedNote?.id === updated.id) setSelectedNote(updated);
  };

  const handleNoteDeleted = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setSelectedNote(null);
  };

  return (
    <div className="p-6 lg:p-10 max-w-4xl mx-auto">
      <div className="mb-8 animate-fade-in">
        <h1 className="text-3xl font-display font-bold text-ink-900 mb-1">Search</h1>
        <p className="text-ink-500 text-sm">Find notes by keyword or use AI to search naturally</p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} className="mb-6 animate-slide-up">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your notes…"
              className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-parchment-300 bg-white/70 text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-100 transition-all outline-none text-base"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-3.5 rounded-xl bg-ink-800 text-parchment-100 font-medium hover:bg-ink-700 disabled:opacity-60 transition-all flex items-center gap-2"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
          <button
            type="button"
            onClick={handleAISearch}
            disabled={searching}
            className="px-5 py-3.5 rounded-xl bg-amber-600 text-white font-medium hover:bg-amber-500 disabled:opacity-60 transition-all flex items-center gap-2"
            title="Search with AI"
          >
            <Sparkles className="w-4 h-4" />
            AI Search
          </button>
        </div>
      </form>

      {/* Results */}
      {searching && (
        <div className="flex items-center gap-3 text-ink-500 py-8">
          <Loader2 className="w-5 h-5 animate-spin" />
          Searching…
        </div>
      )}

      {!searching && searched && (
        <p className="text-sm text-ink-500 mb-4">
          {notes.length} result{notes.length !== 1 ? "s" : ""} for &quot;{query}&quot;
        </p>
      )}

      {!searching && notes.length > 0 && (
        <div className="space-y-3 animate-fade-in">
          {notes.map((note) => {
            const colors = getNoteColorClasses(note.color);
            return (
              <div
                key={note.id}
                onClick={() => setSelectedNote(note)}
                className={`rounded-2xl border p-4 cursor-pointer hover:shadow-paper-lg transition-all card-lift ${colors.bg} ${colors.border}`}
                style={{ borderLeftWidth: 3, borderLeftColor: "var(--note-accent)" } as React.CSSProperties}
              >
                <h3 className="font-display font-semibold text-ink-900 mb-1">{note.title}</h3>
                {note.content && (
                  <p className="text-sm text-ink-600 line-clamp-2 mb-2">
                    {truncate(note.content, 200)}
                  </p>
                )}
                <div className="flex items-center gap-3 text-xs text-ink-400">
                  <span>{formatDate(note.updatedAt)}</span>
                  {note.tags && note.tags.length > 0 && (
                    <span>{note.tags.map((t) => `#${t}`).join(" ")}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!searching && searched && notes.length === 0 && (
        <div className="text-center py-16 text-ink-500">
          <Search className="w-12 h-12 mx-auto mb-4 text-ink-300" />
          <p className="font-display font-medium text-lg text-ink-700 mb-1">No results found</p>
          <p className="text-sm">Try different keywords or use AI Search for natural language queries.</p>
        </div>
      )}

      {selectedNote && (
        <EditNoteModal
          note={selectedNote}
          open={!!selectedNote}
          onClose={() => setSelectedNote(null)}
          onUpdated={handleNoteUpdated}
          onDeleted={handleNoteDeleted}
        />
      )}
    </div>
  );
}
