-- =============================================================================
-- AmpleCare AI — Migration 9
-- Wire realtime broadcasts for the tables the dashboard subscribes to.
--
-- Supabase's `supabase_realtime` publication is what drives `.channel(...).on(
--   'postgres_changes', ...)` subscriptions on the client. Tables aren't in the
-- publication by default; without this step the browser's realtime channel
-- connects fine but never receives any events.
--
-- Tables added here:
--   visits        — used by VisitTimeline / useRealtimeVisits
--   alerts        — used by AlertsWidget / useRealtimeAlerts
--   notifications — used by the bell + useRealtimeNotifications
--
-- The publication is created automatically by Supabase. We only ADD TABLE and
-- guard against double-adds so the migration is idempotent on re-run.
-- =============================================================================

DO $$
DECLARE
  tables_to_publish text[] := ARRAY['visits', 'alerts', 'notifications'];
  t text;
  already_in boolean;
BEGIN
  FOREACH t IN ARRAY tables_to_publish LOOP
    SELECT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = t
    ) INTO already_in;

    IF NOT already_in THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- Realtime respects RLS as long as the table has it enabled — all three
-- already do (see migrations 1 + 3). No further policy changes required.
