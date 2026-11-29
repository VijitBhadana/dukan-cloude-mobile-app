// The last few things the buyer searched for, kept on the phone.

import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const KEY = 'dc.recentSearches';
const MAX = 8;

type RecentState = {
  items: string[];
  load: () => Promise<void>;
  add: (q: string) => void;
  remove: (q: string) => void;
  clear: () => void;
};

function persist(items: string[]) {
  void SecureStore.setItemAsync(KEY, JSON.stringify(items)).catch(() => {});
}

export const useRecentSearches = create<RecentState>((set, get) => ({
  items: [],
  load: async () => {
    const raw = await SecureStore.getItemAsync(KEY).catch(() => null);
    try {
      const v = raw ? JSON.parse(raw) : [];
      if (Array.isArray(v)) set({ items: v.filter((x) => typeof x === 'string').slice(0, MAX) });
    } catch {
      // ignore an unreadable list
    }
  },
  add: (q) => {
    const term = q.trim();
    if (!term) return;
    const items = [term, ...get().items.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, MAX);
    set({ items });
    persist(items);
  },
  remove: (q) => {
    const items = get().items.filter((x) => x !== q);
    set({ items });
    persist(items);
  },
  clear: () => {
    set({ items: [] });
    persist([]);
  },
}));
