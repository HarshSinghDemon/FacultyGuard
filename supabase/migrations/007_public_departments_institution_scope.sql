-- ============================================================================
-- FACULTY GUARD — MIGRATION 007
-- Institution Scoping for Active Departments, Safe Orphan Backfill,
-- Case-Insensitive Uniqueness, and Least-Privilege Public Active Read Policy.
-- Safe & Idempotent: Preserves all existing records and custom institutions.
-- ============================================================================

-- 1. Ensure default institution row exists
INSERT INTO public.institutions (name, slug, domain)
VALUES ('Faculty Guard Institution', 'default-institution', 'college.edu')
ON CONFLICT (slug) DO NOTHING;

-- 2. Backfill institution_id on existing departments ONLY where NULL
UPDATE public.departments d
SET institution_id = i.id
FROM public.institutions i
WHERE i.slug = 'default-institution'
  AND d.institution_id IS NULL;

-- 3. Composite index for public signup and Admin active department queries
CREATE INDEX IF NOT EXISTS idx_departments_institution_active
  ON public.departments(institution_id, archived_at, name);

-- 4. Prevent case-insensitive duplicate department names within an institution (safe if clean)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.departments
    GROUP BY institution_id, lower(trim(name))
    HAVING COUNT(*) > 1
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_departments_institution_name_lower
      ON public.departments(institution_id, lower(trim(name)));
  END IF;
END$$;

-- 5. Least-privilege RLS policy for direct anon/authenticated reads:
-- Only active, non-archived departments assigned to an institution are readable.
DROP POLICY IF EXISTS "Departments readable by authenticated or anon" ON public.departments;
DROP POLICY IF EXISTS "Public active departments read" ON public.departments;
CREATE POLICY "Public active departments read"
  ON public.departments FOR SELECT
  TO anon, authenticated
  USING (archived_at IS NULL AND institution_id IS NOT NULL);
