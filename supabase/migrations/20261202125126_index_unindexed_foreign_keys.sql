-- Add covering indexes for foreign-key columns that were not already indexed.
-- All affected tables were empty at migration time; this is additive and non-destructive.
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON public.audit_log (actor_id);
CREATE INDEX IF NOT EXISTS idx_career_hypotheses_user_id ON public.career_hypotheses (user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON public.chat_messages (user_id);
CREATE INDEX IF NOT EXISTS idx_consent_log_user_id ON public.consent_log (user_id);
CREATE INDEX IF NOT EXISTS idx_discovery_sessions_user_id ON public.discovery_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_evidence_item_id ON public.evidence (item_id);
CREATE INDEX IF NOT EXISTS idx_manual_payments_user_id ON public.manual_payments (user_id);
CREATE INDEX IF NOT EXISTS idx_manual_payments_verified_by ON public.manual_payments (verified_by);
CREATE INDEX IF NOT EXISTS idx_mentor_messages_user_id ON public.mentor_messages (user_id);
CREATE INDEX IF NOT EXISTS idx_my_path_actions_user_id ON public.my_path_actions (user_id);
CREATE INDEX IF NOT EXISTS idx_payments_reviewed_by ON public.payments (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments (user_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_items_portfolio_id ON public.portfolio_items (portfolio_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_items_user_id ON public.portfolio_items (user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_application_id ON public.reminders (application_id);
CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON public.reminders (user_id);
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports (user_id);
