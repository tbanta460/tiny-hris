'use client';

import { create } from 'zustand';
import type { GameSnapshot } from '@/server/game/models';

async function api<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method, cache: 'no-store', credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Unable to contact game server.');
  return data as T;
}
let initialization: Promise<GameSnapshot> | undefined;
async function initialize() {
  const response = await fetch('/api/game', { cache: 'no-store', credentials: 'same-origin' });
  if (response.status === 401) return api<GameSnapshot>('/api/game/session', 'POST');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Unable to load game.');
  return data as GameSnapshot;
}
type AgencyStore = {
  snapshot: GameSnapshot | null; loading: boolean; busy: boolean; error: string | null;
  load: () => Promise<void>;
  act: (url: string, body?: unknown) => Promise<void>;
};
export const useAgencyStore = create<AgencyStore>((set, get) => ({
  snapshot: null, loading: true, busy: false, error: null,
  load: async () => {
    set({ loading: !get().snapshot, error: null });
    try {
      initialization ??= initialize();
      set({ snapshot: await initialization, loading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Unable to load game.', loading: false });
    } finally { initialization = undefined; }
  },
  act: async (url, body) => {
    if (get().busy) return;
    set({ busy: true, error: null });
    try {
      await api(url, 'POST', body);
      set({ snapshot: await api<GameSnapshot>('/api/game') });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Action failed.' });
    } finally { set({ busy: false }); }
  },
}));
