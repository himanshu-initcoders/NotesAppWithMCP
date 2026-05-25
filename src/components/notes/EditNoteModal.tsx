"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Hash, Trash2, Pin, PinOff, Sparkles, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate, NOTE_COLORS } from "@/lib/utils";
import type { Note } from "@/types";

interface Props {
  note: Note;
  open: boolean;
  onClose: () => void;
  onUpdated: (note: Note) => void;
  onDeleted: (id: string) => void;
}

export default function EditNoteModal({ note, open, onClose, onUpdated, onDeleted }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tags, setTags] = useState((note.tags ?? []).join(", "));
  const [color, setColor] = useState(note.color ?? "default");
  const [saving, setSaving] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
    setTags((note.tags ?? []).join(", "));
    setColor(note.color ?? "default");
    setDirty(false);
  }, [note]);

  if (!open) return null;

  const handleSave = async () => {
    if (!title.trim()) { toast.error("Title is required"); return; }
    setSaving(true);
    try {
      const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean);
      const res = await fetch(`/api/notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content, tags: tagList, color }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdated(data.note);
        toast.success("Saved!");
        setDirty(false);
        router.refresh();
      } else {
        toast.error("Failed to save");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this note permanently?")) return;
    const res = await fetch(`/api/notes/${note.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Note deleted");
      onDeleted(note.id);
      onClose();
      router.refresh();
    } else {
      toast.error("Failed to delete");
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
    try {
      const res = await fetch(`/api/notes/${note.id}/summarize`, { method: "POST" });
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

  const handleClose = () => {
    if (dirty) {
      if (!confirm("You have unsaved changes. Discard?")) return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative w-full max-w-3xl bg-parchment-50 rounded-2xl shadow-paper-xl border border-parchment-200 animate-slide-up flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-parchment-200 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePin}
              className="p-1.5 rounded-lg text-ink-400 hover:text-amber-600 hover:bg-amber-50 transition-all"
              title={note.isPinned ? "Unpin" : "Pin"}
            >
              {note.isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
            </button>
            <button
              onClick={handleSummarize}
              disabled={summarizing}
              className="p-1.5 rounded-lg text-ink-400 hover:text-amber-600 hover:bg-amber-50 transition-all disabled:opacity-50"
              title="AI Summary"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          </div>

          <span className="text-xs text-ink-400">
            Edited {formatDate(note.updatedAt)}
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              className="p-1.5 rounded-lg text-ink-400 hover:text-red-600 hover:bg-red-50 transition-all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleClose}
              className="p-1.5 rounded-lg text-ink-400 hover:text-ink-700 hover:bg-parchment-200 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* AI Summary banner */}
        {note.summary && (
          <div className="mx-6 mt-4 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 flex gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-700 mb-0.5">AI Summary</p>
              <p className="text-sm text-amber-800">{note.summary}</p>
            </div>
          </div>
        )}

        {/* Editor */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          <input
            value={title}
            onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
            placeholder="Note title…"
            className="w-full text-2xl font-display font-bold text-ink-900 bg-transparent border-none outline-none placeholder-ink-300"
          />

          <div className="ink-divider" />

          <textarea
            value={content}
            onChange={(e) => { setContent(e.target.value); setDirty(true); }}
            placeholder="Write your note here…"
            className="note-editor w-full min-h-[300px]"
          />
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-4 border-t border-parchment-200 space-y-3">
          {/* Tags */}
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-ink-400 shrink-0" />
            <input
              value={tags}
              onChange={(e) => { setTags(e.target.value); setDirty(true); }}
              placeholder="Tags (comma separated)"
              className="flex-1 text-sm text-ink-700 bg-transparent border-none outline-none placeholder-ink-400"
            />
          </div>

          <div className="flex items-center justify-between">
            {/* Color */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-500">Color:</span>
              <div className="flex gap-1.5">
                {NOTE_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setColor(c.id); setDirty(true); }}
                    className={cn(
                      "w-5 h-5 rounded-full border-2 transition-all",
                      c.bg,
                      color === c.id ? "border-ink-700 scale-110" : "border-transparent hover:scale-105"
                    )}
                    title={c.label}
                  />
                ))}
              </div>
            </div>

            {/* Save */}
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-ink-800 text-parchment-100 text-sm font-medium hover:bg-ink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all btn-shine"
            >
              {saving ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              ) : (
                <><Save className="w-4 h-4" /> Save</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
