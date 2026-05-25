"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2, Sparkles, BookOpen, FilePlus } from "lucide-react";
import { formatDate, getNoteColorClasses } from "@/lib/utils";
import type { Note } from "@/types";
import type { ChatMessage } from "@/lib/ai";
import EditNoteModal from "@/components/notes/EditNoteModal";

interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  notes?: Note[];
  created?: boolean;
  timestamp: Date;
}

const SUGGESTIONS = [
  "Create a note: title is Team Sync, discuss sprint goals and blockers",
  "Summarize all my available notes",
  "Find my notes about project planning",
  "List all my notes",
];

export default function AIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      text: text.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // Build conversation history from previous messages (exclude the one just added)
      const history: ChatMessage[] = messages
        .filter((m) => m.role === "user" || m.role === "ai")
        .map((m) => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.text,
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text.trim(), history }),
      });

      const data = await res.json();

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "ai",
        text: data.response ?? "Sorry, I couldn't process that.",
        notes: data.notes ?? [],
        created: data.created ?? false,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "ai",
          text: "Something went wrong. Please try again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleNoteUpdated = (note: Note) => {
    if (selectedNote?.id === note.id) setSelectedNote(note);
  };

  return (
    <div className="flex flex-col h-full p-6 lg:p-10">
      {/* Header */}
      <div className="mb-6 animate-fade-in shrink-0">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
            <Bot className="w-5 h-5 text-amber-700" />
          </div>
          <h1 className="text-3xl font-display font-bold text-ink-900">AI Assistant</h1>
        </div>
        <p className="text-ink-500 text-sm ml-13">
          Ask me to find, summarize, or explore your notes naturally
        </p>
      </div>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {messages.length === 0 && (
          <div className="animate-fade-in">
            <div className="text-center py-12">
              <Sparkles className="w-12 h-12 text-amber-400 mx-auto mb-4 animate-float" />
              <h3 className="font-display font-semibold text-xl text-ink-800 mb-2">
                What are you looking for?
              </h3>
              <p className="text-ink-500 text-sm mb-8">
                I can search your notes and help you find what you need.
              </p>

              {/* Suggestions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-left px-4 py-3 rounded-xl bg-white/70 border border-parchment-200 text-sm text-ink-700 hover:bg-parchment-100 hover:border-parchment-300 transition-all shadow-paper"
                  >
                    &ldquo;{s}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 animate-slide-up ${msg.role === "user" ? "flex-row-reverse" : ""}`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${
                msg.role === "user" ? "bg-ink-700" : "bg-amber-100"
              }`}
            >
              {msg.role === "user" ? (
                <User className="w-4 h-4 text-parchment-200" />
              ) : (
                <Bot className="w-4 h-4 text-amber-700" />
              )}
            </div>

            {/* Bubble */}
            <div className={`max-w-[75%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-2`}>
              <div
                className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "chat-user rounded-tr-sm"
                    : "chat-ai rounded-tl-sm"
                }`}
              >
                {msg.text}
              </div>

              {/* Note results */}
              {msg.notes && msg.notes.length > 0 && (
                <div className="space-y-2 w-full">
                  <p className="text-xs text-ink-400 flex items-center gap-1">
                    {msg.created ? (
                      <><FilePlus className="w-3 h-3 text-green-500" /><span className="text-green-600 font-medium">Note created</span></>
                    ) : (
                      <><BookOpen className="w-3 h-3" />{msg.notes.length} note{msg.notes.length !== 1 ? "s" : ""} found</>
                    )}
                  </p>
                  {msg.notes.map((note) => {
                    const colors = getNoteColorClasses(note.color);
                    return (
                      <div
                        key={note.id}
                        onClick={() => setSelectedNote(note)}
                        className={`rounded-xl border p-3 cursor-pointer hover:shadow-paper transition-all text-sm ${colors.bg} ${colors.border}`}
                        style={{ borderLeftWidth: 2, borderLeftColor: "var(--note-accent)" } as React.CSSProperties}
                      >
                        <p className="font-semibold text-ink-900 text-sm line-clamp-1">{note.title}</p>
                        {note.content && (
                          <p className="text-xs text-ink-600 mt-0.5 line-clamp-2">{note.content}</p>
                        )}
                        <p className="text-xs text-ink-400 mt-1">{formatDate(note.updatedAt)}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              <span className="text-xs text-ink-400">
                {msg.timestamp.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 animate-fade-in">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
              <Bot className="w-4 h-4 text-amber-700" />
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-tl-sm chat-ai">
              <Loader2 className="w-4 h-4 animate-spin text-ink-500" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0">
        <form
          onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
          className="flex gap-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your notes…"
            disabled={loading}
            className="flex-1 px-4 py-3.5 rounded-xl border border-parchment-300 bg-white/70 text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-100 outline-none transition-all disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="w-12 h-12 rounded-xl bg-ink-800 text-parchment-100 flex items-center justify-center hover:bg-ink-700 disabled:opacity-50 transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>

      {selectedNote && (
        <EditNoteModal
          note={selectedNote}
          open={!!selectedNote}
          onClose={() => setSelectedNote(null)}
          onUpdated={handleNoteUpdated}
          onDeleted={(id) => {
            setSelectedNote(null);
            setMessages((prev) =>
              prev.map((m) => ({
                ...m,
                notes: m.notes?.filter((n) => n.id !== id),
              }))
            );
          }}
        />
      )}
    </div>
  );
}
