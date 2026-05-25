export interface Note {
  id: string;
  userId: string;
  title: string;
  content: string;
  tags: string[] | null;
  isPinned: boolean;
  color: string | null;
  summary: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NoteFormData {
  title: string;
  content: string;
  tags: string;
  color: string;
}

export interface SearchResult {
  notes: Note[];
  query: string;
  total: number;
}

export interface NoteStats {
  total: number;
  pinned: number;
  thisWeek: number;
}

// Extend NextAuth types
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
    };
  }
}
