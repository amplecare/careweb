'use client';

/**
 * Hook: today's visits + realtime updates.
 *
 *   - Loads visits for `organisationId` whose `scheduled_start` falls in
 *     today's calendar window on mount.
 *   - Subscribes to INSERT and UPDATE postgres-changes events scoped to the
 *     same org via `subscribeToVisits`.
 *   - On INSERT: prepend the row if it's still in today's window.
 *   - On UPDATE: replace the matching row in place; remove it if its
 *     scheduled_start moved out of today.
 *
 * The hook only knows about "today" — VisitTimeline and similar widgets
 * own their own filter logic on top of this for "this week", "tomorrow",
 * etc. Keeping the dataset narrow keeps the realtime payload tight.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { subscribeToVisits, type Visit } from '@/lib/realtime/visits';

interface UseRealtimeVisitsResult {
  visits: Visit[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

function startOfToday(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function endOfToday(): string {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

function inToday(iso: string): boolean {
  const t = new Date(iso).getTime();
  return t >= new Date(startOfToday()).getTime() && t <= new Date(endOfToday()).getTime();
}

export function useRealtimeVisits(organisationId: string | null): UseRealtimeVisitsResult {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const refresh = useCallback(async () => {
    if (!organisationId) {
      setVisits([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const { data, error: queryError } = await supabase
      .from('visits')
      .select('*')
      .eq('organisation_id', organisationId)
      .gte('scheduled_start', startOfToday())
      .lte('scheduled_start', endOfToday())
      .order('scheduled_start', { ascending: true });
    if (queryError) {
      setError(queryError.message);
      setIsLoading(false);
      return;
    }
    setError(null);
    setVisits((data ?? []) as Visit[]);
    setIsLoading(false);
  }, [supabase, organisationId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!organisationId) return;
    const off = subscribeToVisits(supabase, organisationId, (event) => {
      setVisits((prev) => {
        if (event.type === 'INSERT') {
          if (prev.some((v) => v.id === event.visit.id)) return prev;
          if (!inToday(event.visit.scheduled_start)) return prev;
          return [...prev, event.visit].sort(
            (a, b) =>
              new Date(a.scheduled_start).getTime() -
              new Date(b.scheduled_start).getTime(),
          );
        }
        // UPDATE
        const inWindow = inToday(event.visit.scheduled_start);
        const exists = prev.some((v) => v.id === event.visit.id);
        if (!inWindow) {
          return prev.filter((v) => v.id !== event.visit.id);
        }
        if (!exists) {
          // Row was moved into today's window from elsewhere — accept it.
          return [...prev, event.visit].sort(
            (a, b) =>
              new Date(a.scheduled_start).getTime() -
              new Date(b.scheduled_start).getTime(),
          );
        }
        return prev.map((v) => (v.id === event.visit.id ? event.visit : v));
      });
    });
    return off;
  }, [supabase, organisationId]);

  return { visits, isLoading, error, refresh };
}
