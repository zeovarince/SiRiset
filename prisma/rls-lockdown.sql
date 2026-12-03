-- SiRiset — Supabase Row Level Security (RLS) Lockdown
-- Jalankan sekali di Supabase SQL Editor (atau via psql) setelah `npm run db:push`.
--
-- Tujuan:
-- Mengaktifkan RLS pada seluruh 13 tabel di schema `public` tanpa memberi policy
-- ke role `anon` maupun `authenticated`. Dengan demikian, Supabase PostgREST Data API
-- tidak dapat membaca/mengubah data apa pun dari luar, sementara koneksi server-side
-- Prisma (memakai role `postgres`) tetap memiliki akses penuh.

ALTER TABLE public.users                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_vacancies    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logbooks              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logbook_reviews       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_reports      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monev_evaluations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_outputs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_assessments     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simpelmas_sync_logs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs            ENABLE ROW LEVEL SECURITY;
