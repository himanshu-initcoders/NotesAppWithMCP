"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Hash, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { NOTE_COLORS } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CreateNoteModal({ open, onClose }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [color, setColor] = useState("default");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error("Title is required"); return; }

    setLoading(true);
    try {
      const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean);
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content, tags: tagList, color }),
      });

      if (res.ok) {
        toast.success("Note created!");
        setTitle(""); setContent(""); setTags(""); setColor("default");
        onClose();
        router.refresh();
      } else {
        toast.error("Failed to create note");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-parchment-50 rounded-2xl shadow-paper-xl border border-parchment-200 animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-parchment-200">
          <h2 className="text-xl font-display font-semibold text-ink-800">New Note</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-400 hover:text-ink-700 hover:bg-parchment-200 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Title */}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title…"
            className="w-full text-xl font-display font-semibold text-ink-900 bg-transparent border-none outline-none placeholder-ink-300"
            autoFocus
          />

          <div className="ink-divider" />

          {/* Content */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Start writing your note…"
            rows={8}
            className="note-editor w-full"
          />

          {/* Tags */}
          <div className="flex items-center gap-2 pt-2">
            <Hash className="w-4 h-4 text-ink-400 shrink-0" />
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Tags (comma separated)"
              className="flex-1 text-sm text-ink-700 bg-transparent border-none outline-none placeholder-ink-400"
            />
          </div>

          {/* Color picker */}
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs text-ink-500 shrink-0">Color:</span>
            <div className="flex gap-2">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  className={cn(
                    "w-6 h-6 rounded-full border-2 transition-all",
                    c.bg,
                    color === c.id ? "border-ink-700 scale-110" : "border-transparent hover:scale-105"
                  )}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2 border-t border-parchment-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm text-ink-600 hover:bg-parchment-200 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-ink-800 text-parchment-100 text-sm font-medium hover:bg-ink-700 disabled:opacity-60 flex items-center gap-2 transition-all btn-shine"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : "Save Note"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
