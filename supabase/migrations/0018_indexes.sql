-- Lookups by person. flags(user_id) is already covered by its unique index.
create index if not exists signups_user on public.signups (user_id);
create index if not exists meetings_tutor on public.meetings (tutor_id);
create index if not exists meetings_status_start on public.meetings (status, starts_at);
create index if not exists attendance_user on public.attendance (user_id);
create index if not exists audit_subject on public.audit (subject_id);
create index if not exists audit_meeting on public.audit (meeting_id);
