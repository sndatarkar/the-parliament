-- pg_cron logs every run in cron.job_run_details and never prunes it. The 10s
-- Vyapaar timer and 15s outbox drain add about 14,400 rows a day between them.
-- Run once on the prod DB: keeps 3 days of history, cleaned nightly.
select cron.schedule(
  'cron-history-cleanup',
  '20 21 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$
);
-- To remove: select cron.unschedule('cron-history-cleanup');
