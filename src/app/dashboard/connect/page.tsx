"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Key,
  Plus,
  Trash2,
  Copy,
  Check,
  Eye,
  EyeOff,
  Plug,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}

const MCP_URL =
  process.env.NEXT_PUBLIC_MCP_URL ?? "http://localhost:3001";

function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-parchment-200 bg-ink-900 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-ink-700">
        <span className="text-xs text-ink-400 font-mono">{label}</span>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 text-xs text-ink-400 hover:text-parchment-200 transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <pre className="p-4 text-xs text-parchment-300 overflow-x-auto leading-relaxed">{code}</pre>
    </div>
  );
}

export default function ConnectPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newKeyName, setNewKeyName] = useState("Default");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [showRevealedKey, setShowRevealedKey] = useState(false);
  const [selectedKeyId, setSelectedKeyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mcp-keys");
      const data = await res.json();
      setKeys(data.keys ?? []);
      if (!selectedKeyId && data.keys?.length > 0) {
        setSelectedKeyId(data.keys[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedKeyId]);

  useEffect(() => {
    fetchKeys();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async () => {
    if (!newKeyName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/mcp-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName.trim() }),
      });
      const data = await res.json();
      setRevealedKey(data.rawKey);
      setShowRevealedKey(true);
      setSelectedKeyId(data.key.id);
      await fetchKeys();
      toast.success("API key generated — copy it now, it won't be shown again.");
    } catch {
      toast.error("Failed to generate key.");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setDeleting(id);
    try {
      await fetch(`/api/mcp-keys/${id}`, { method: "DELETE" });
      if (revealedKey && selectedKeyId === id) setRevealedKey(null);
      if (selectedKeyId === id) setSelectedKeyId(null);
      await fetchKeys();
      toast.success("API key revoked.");
    } catch {
      toast.error("Failed to revoke key.");
    } finally {
      setDeleting(null);
    }
  };

  const activeKey = keys.find((k) => k.id === selectedKeyId) ?? keys[0];
  const displayKey = revealedKey && selectedKeyId === activeKey?.id
    ? revealedKey
    : activeKey
    ? `${activeKey.keyPrefix}${"•".repeat(28)}`
    : "nk_your_api_key";

  const cursorConfig = JSON.stringify(
    {
      mcpServers: {
        "my-notes": {
          url: `${MCP_URL}/mcp`,
          headers: { Authorization: `Bearer ${displayKey}` },
        },
      },
    },
    null,
    2
  );

  const claudeConfig = JSON.stringify(
    {
      mcpServers: {
        "my-notes": {
          command: "npx",
          args: [
            "-y",
            "mcp-remote",
            `${MCP_URL}/mcp`,
            "--header",
            `Authorization: Bearer ${displayKey}`,
          ],
        },
      },
    },
    null,
    2
  );

  return (
    <div className="p-6 lg:p-10 max-w-3xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
            <Plug className="w-5 h-5 text-violet-700" />
          </div>
          <h1 className="text-3xl font-display font-bold text-ink-900">Connect</h1>
        </div>
        <p className="text-ink-500 text-sm ml-13">
          Use your notes from Cursor, Claude Desktop, or any MCP-compatible AI tool.
        </p>
      </div>

      {/* MCP Server URL */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-ink-700 uppercase tracking-wider mb-3">
          MCP Server URL
        </h2>
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-parchment-100 border border-parchment-300">
          <code className="flex-1 text-sm text-ink-800 font-mono">{MCP_URL}/mcp</code>
          <button
            onClick={() => {
              navigator.clipboard.writeText(`${MCP_URL}/mcp`);
              toast.success("URL copied");
            }}
            className="text-ink-400 hover:text-ink-700 transition-colors"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-ink-400 mt-2">
          Make sure the MCP server is running (<code className="font-mono">npm run mcp:dev</code>).
        </p>
      </section>

      {/* API Keys */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-ink-700 uppercase tracking-wider">
            API Keys
          </h2>
          <button
            onClick={fetchKeys}
            className="text-ink-400 hover:text-ink-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Create key */}
        <div className="flex gap-2 mb-4">
          <input
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key name (e.g. Cursor, Claude)"
            className="flex-1 px-3 py-2.5 rounded-xl border border-parchment-300 bg-white text-sm text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-100 outline-none transition-all"
          />
          <button
            onClick={handleCreate}
            disabled={creating || !newKeyName.trim()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ink-800 text-parchment-100 text-sm font-medium hover:bg-ink-700 disabled:opacity-50 transition-all"
          >
            <Plus className="w-4 h-4" />
            {creating ? "Generating…" : "Generate Key"}
          </button>
        </div>

        {/* Revealed key banner */}
        {revealedKey && (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
            <div className="flex items-start gap-3 mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800 font-medium">
                Copy your key now — it will not be shown again.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white rounded-lg border border-amber-200 px-3 py-2">
              <code className="flex-1 text-xs font-mono text-ink-800 break-all">
                {showRevealedKey ? revealedKey : `${revealedKey.slice(0, 14)}${"•".repeat(30)}`}
              </code>
              <button
                onClick={() => setShowRevealedKey((v) => !v)}
                className="text-ink-400 hover:text-ink-600 transition-colors shrink-0"
              >
                {showRevealedKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(revealedKey);
                  toast.success("Key copied to clipboard");
                }}
                className="text-ink-400 hover:text-ink-600 transition-colors shrink-0"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Keys list */}
        {loading ? (
          <p className="text-sm text-ink-400 py-4 text-center">Loading keys…</p>
        ) : keys.length === 0 ? (
          <div className="rounded-xl border border-dashed border-parchment-300 py-8 text-center">
            <Key className="w-8 h-8 text-parchment-400 mx-auto mb-2" />
            <p className="text-sm text-ink-500">No API keys yet. Generate one above.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {keys.map((key) => (
              <div
                key={key.id}
                onClick={() => setSelectedKeyId(key.id)}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                  selectedKeyId === key.id
                    ? "border-ink-500 bg-ink-50 shadow-paper"
                    : "border-parchment-200 bg-white hover:border-parchment-400"
                }`}
              >
                <Key className="w-4 h-4 text-ink-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink-900">{key.name}</p>
                  <p className="text-xs text-ink-400 font-mono">{key.keyPrefix}</p>
                </div>
                <div className="text-right text-xs text-ink-400 shrink-0">
                  <p>Created {new Date(key.createdAt).toLocaleDateString()}</p>
                  {key.lastUsedAt && (
                    <p>Last used {new Date(key.lastUsedAt).toLocaleDateString()}</p>
                  )}
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleRevoke(key.id); }}
                  disabled={deleting === key.id}
                  className="text-ink-300 hover:text-red-500 transition-colors shrink-0 disabled:opacity-40"
                  title="Revoke key"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Config snippets */}
      <section>
        <h2 className="text-sm font-semibold text-ink-700 uppercase tracking-wider mb-4">
          Config Snippets
        </h2>
        {!activeKey && (
          <p className="text-sm text-ink-400 mb-4">
            Generate an API key above to see your personalised config.
          </p>
        )}

        <div className="space-y-6">
          {/* Cursor */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded bg-ink-800 flex items-center justify-center">
                <span className="text-parchment-100 text-xs font-bold">C</span>
              </div>
              <h3 className="text-sm font-semibold text-ink-800">Cursor</h3>
              <span className="text-xs text-ink-400">~/.cursor/mcp.json</span>
            </div>
            <CodeBlock code={cursorConfig} label="~/.cursor/mcp.json" />
          </div>

          {/* Claude Desktop */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded bg-orange-100 flex items-center justify-center">
                <span className="text-orange-700 text-xs font-bold">A</span>
              </div>
              <h3 className="text-sm font-semibold text-ink-800">Claude Desktop</h3>
              <span className="text-xs text-ink-400">claude_desktop_config.json</span>
            </div>
            <p className="text-xs text-ink-400 mb-2">
              Requires <code className="font-mono">npx mcp-remote</code> (proxy for HTTP transport).
            </p>
            <CodeBlock code={claudeConfig} label="claude_desktop_config.json" />
          </div>

          {/* Generic */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded bg-parchment-200 flex items-center justify-center">
                <span className="text-ink-700 text-xs font-bold">?</span>
              </div>
              <h3 className="text-sm font-semibold text-ink-800">Any MCP Client (HTTP)</h3>
            </div>
            <CodeBlock
              code={`URL:  ${MCP_URL}/mcp\nAuth: Authorization: Bearer ${displayKey}`}
              label="HTTP connection details"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
