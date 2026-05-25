"use client";

import { useState } from "react";
import { Pin, PinOff, Trash2, Pencil, Sparkles, MoreVertical } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate, getNoteColorClasses, truncate } from "@/lib/utils";
import type { Note } from "@/types";
import EditNoteModal from "./EditNoteModal";

interface Props {
  note: Note;
  index: number;
  onDeleted: (id: string) => void;
  onUpdated: (note: Note) => void;
}

export default function NoteCard({ note, index, onDeleted, onUpdated }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [summarizing, setSummarizing] = useState(false);

  const colors = getNoteColorClasses(note.color);

  const handleDelete = async () => {
    if (!confirm("Delete this note?")) return;
    const res = await fetch(`/api/notes/${note.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Note deleted");
      onDeleted(note.id);
    } else {
      toast.error("Failed to delete note");
    }
  };

  const handlePin = async () => {
    const res = await fetch(`/api/notes/${note.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !note.isPinned }),
    });
    if (res.ok) {
      const data = await res.json();
      onUpdated(data.note);
      toast.success(note.isPinned ? "Unpinned" : "Pinned");
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    setMenuOpen(false);
    try {
      const res = await fetch(`/api/notes/${note.id}/summarize`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        onUpdated(data.note);
        toast.success("Summary generated!");
      } else {
        const err = await res.json();
        toast.error(err.error ?? "Failed to summarize");
      }
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          "relative rounded-2xl border p-4 shadow-paper card-lift cursor-pointer group animate-slide-up",
          `note-color-${note.color ?? "default"}`,
          colors.bg,
          colors.border,
          `stagger-${Math.min(index + 1, 5)}`
        )}
        style={{ borderLeftWidth: 3, borderLeftColor: "var(--note-accent)" }}
        onClick={() => setEditOpen(true)}
      >
        {/* Pin ribbon */}
        {note.isPinned && <div className="pin-ribbon" />}

        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-display font-semibold text-ink-900 text-sm leading-snug line-clamp-2 flex-1">
            {note.title}
          </h3>

          {/* Actions menu */}
          <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-ink-400 hover:text-ink-700 hover:bg-black/5 transition-all opacity-0 group-hover:opacity-100"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-8 z-20 bg-white rounded-xl border border-parchment-200 shadow-paper-lg py-1 min-w-[160px]">
                  <button
                    onClick={() => { setEditOpen(true); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink-700 hover:bg-parchment-50 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={handlePin}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink-700 hover:bg-parchment-50 transition-colors"
                  >
                    {note.isPinned
                      ? <><PinOff className="w-3.5 h-3.5" /> Unpin</>
                      : <><Pin className="w-3.5 h-3.5" /> Pin</>}
                  </button>
                  <button
                    onClick={handleSummarize}
                    disabled={summarizing}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink-700 hover:bg-parchment-50 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    {summarizing ? "Summarizing…" : "AI Summary"}
                  </button>
                  <div className="h-px bg-parchment-200 my-1" />
                  <button
                    onClick={handleDelete}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* AI Summary */}
        {note.summary && (
          <div className="mb-2 px-2 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex gap-1.5">
            <Sparkles className="w-3 h-3 shrink-0 mt-0.5 text-amber-500" />
            <span className="line-clamp-2">{note.summary}</span>
          </div>
        )}

        {/* Content */}
        {note.content && (
          <p className="text-xs text-ink-600 line-clamp-3 note-prose mb-3">
            {truncate(note.content, 180)}
          </p>
        )}

        {/* Tags */}
        {note.tags && note.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {note.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full bg-ink-100 text-ink-600 text-xs"
              >
                #{tag}
              </span>
            ))}
            {note.tags.length > 3 && (
              <span className="px-2 py-0.5 rounded-full bg-ink-100 text-ink-500 text-xs">
                +{note.tags.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Footer */}
        <p className="text-xs text-ink-400 mt-auto">
          {formatDate(note.updatedAt)}
        </p>
      </div>

      <EditNoteModal
        note={note}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onUpdated={onUpdated}
        onDeleted={onDeleted}
      />
    </>
  );
}
