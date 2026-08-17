'use client';

/**
 * Hook: unresolved alerts + realtime new-alert push.
 *
 *   - Loads unresolved alerts for `organisationId` on mount (most recent
 *     50, ordered newest first).
 *   - Subscribes to INSERTs via `subscribeToAlerts`.
 *   - Plays a subtle notification chime on new `critical` severity alerts,
 *     opt-in per user via localStorage flag `amplecare:alert-sounds`.
 *   - Exposes `markResolved(id)` which UPDATEs the row (RLS pins the write
 *     to the org).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { subscribeToAlerts, type Alert } from '@/lib/realtime/alerts';

interface UseRealtimeAlertsResult {
  alerts: Alert[];
  unresolvedCount: number;
  isLoading: boolean;
  error: string | null;
  markResolved: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const SOUND_PREFERENCE_KEY = 'amplecare:alert-sounds';
const LIMIT = 50;

/**
 * Tiny WebAudio bleep so we don't need to ship an mp3. Two-note chime
 * (G5 → E5) — short, polite, and skips silently if the user has audio
 * disabled or the API isn't available (older Safari sometimes).
 */
function playChime() {
  try {
    type AudioContextConstructor = typeof AudioContext;
    const w = window as unknown as { webkitAudioContext?: AudioContextConstructor };
    const Ctx: AudioContextConstructor | undefined = window.AudioContext ?? w.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);

    [784, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.18);
      osc.connect(gain);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.25);
    });

    window.setTimeout(() => ctx.close(), 800);
  } catch {
    /* ignore */
  }
}

function soundsEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_PREFERENCE_KEY) === '1';
  } catch {
    return false;
  }
}

export function useRealtimeAlerts(organisationId: string | null): UseRealtimeAlertsResult {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const refresh = useCallback(async () => {
    if (!organisationId) {
      setAlerts([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const { data, error: queryError } = await supabase
      .from('alerts')
      .select('*')
      .eq('organisation_id', organisationId)
      .eq('resolved', false)
      .order('created_at', { ascending: false })
      .limit(LIMIT);
    if (queryError) {
      setError(queryError.message);
      setIsLoading(false);
      return;
    }
    setError(null);
    setAlerts((data ?? []) as Alert[]);
    setIsLoading(false);
  }, [supabase, organisationId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!organisationId) return;
    const off = subscribeToAlerts(supabase, organisationId, (alert) => {
      setAlerts((prev) => {
        if (prev.some((a) => a.id === alert.id)) return prev;
        return [alert, ...prev].slice(0, LIMIT);
      });
      if (alert.severity === 'critical' && soundsEnabled()) {
        playChime();
      }
    });
    return off;
  }, [supabase, organisationId]);

  const markResolved = useCallback(
    async (id: string) => {
      // Optimistic — drop from the list immediately.
      const before = alerts;
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      const { error: updateError } = await supabase
        .from('alerts')
        .update({ resolved: true })
        .eq('id', id);
      if (updateError) {
        setError(updateError.message);
        setAlerts(before);
      }
    },
    [supabase, alerts],
  );

  return {
    alerts,
    unresolvedCount: alerts.length,
    isLoading,
    error,
    markResolved,
    refresh,
  };
}
