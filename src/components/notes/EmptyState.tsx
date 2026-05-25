import { BookOpen, Search } from "lucide-react";

interface Props {
  hasQuery: boolean;
}

export default function EmptyState({ hasQuery }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in">
      <div className="w-20 h-20 rounded-2xl bg-parchment-200 flex items-center justify-center mb-6 float">
        {hasQuery ? (
          <Search className="w-9 h-9 text-ink-500" />
        ) : (
          <BookOpen className="w-9 h-9 text-ink-500" />
        )}
      </div>
      <h3 className="text-xl font-display font-semibold text-ink-800 mb-2">
        {hasQuery ? "No notes found" : "Your notebook is empty"}
      </h3>
      <p className="text-ink-500 max-w-sm text-sm leading-relaxed">
        {hasQuery
          ? "Try different keywords or check your spelling."
          : "Click 'New Note' in the sidebar to capture your first thought."}
      </p>
    </div>
  );
}
