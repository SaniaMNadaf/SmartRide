-- SmartRide Phase H1: Non-Destructive Additive Migration (Final 4 Corrections)
-- Preserves all 7 existing tables, relationships, and rows.

BEGIN;

-- 1. Extend public.profiles + in-migration duplicate guards
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS usn TEXT,
  ADD COLUMN IF NOT EXISTS staff_id TEXT,
  ADD COLUMN IF NOT EXISTS driver_code TEXT,
  ADD COLUMN IF NOT EXISTS admin_code TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS academic_year TEXT,
  ADD COLUMN IF NOT EXISTS designation TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles WHERE usn IS NOT NULL GROUP BY usn HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: duplicate non-null values found in public.profiles.usn';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE staff_id IS NOT NULL GROUP BY staff_id HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: duplicate non-null values found in public.profiles.staff_id';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE driver_code IS NOT NULL GROUP BY driver_code HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: duplicate non-null values found in public.profiles.driver_code';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE admin_code IS NOT NULL GROUP BY admin_code HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: duplicate non-null values found in public.profiles.admin_code';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_profiles_usn
  ON public.profiles(usn) WHERE usn IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_profiles_staff_id
  ON public.profiles(staff_id) WHERE staff_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_profiles_driver_code
  ON public.profiles(driver_code) WHERE driver_code IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_profiles_admin_code
  ON public.profiles(admin_code) WHERE admin_code IS NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE role IS NULL OR role NOT IN ('student', 'lecturer', 'driver', 'admin')
  ) THEN
    RAISE EXCEPTION 'Migration aborted: public.profiles contains NULL or unsupported role values';
  END IF;
END $$;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (
    role IS NOT NULL
    AND role IN ('student', 'lecturer', 'driver', 'admin')
  );

-- Preserve handle_new_user() with hardened search_path & safe role restriction
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_role TEXT;
  v_name TEXT;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'student');
  -- Never grant 'driver' or 'admin' from client-editable signup metadata
  IF v_role NOT IN ('student', 'lecturer') THEN
    v_role := 'student';
  END IF;

  v_name := COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1));

  INSERT INTO public.profiles (id, name, role)
  VALUES (NEW.id, v_name, v_role)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Prevent changing a driver's role while still assigned to a bus
CREATE OR REPLACE FUNCTION public.validate_profile_driver_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF OLD.role = 'driver' AND NEW.role <> 'driver' THEN
    IF EXISTS (SELECT 1 FROM public.buses WHERE driver_id = NEW.id) THEN
      RAISE EXCEPTION 'Cannot change role of profile % from driver while assigned to a bus', NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_validate_driver_role_change ON public.profiles;
CREATE TRIGGER trg_profiles_validate_driver_role_change
  BEFORE UPDATE OF role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.validate_profile_driver_role_change();

-- 2. Extend public.buses + catalog-verified FK (ON DELETE SET NULL) + duplicate & role guards
ALTER TABLE public.buses
  ADD COLUMN IF NOT EXISTS registration TEXT,
  ADD COLUMN IF NOT EXISTS driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

DO $$
DECLARE
  v_fk RECORD;
  v_fk_count INTEGER := 0;
BEGIN
  FOR v_fk IN
    SELECT
      c.conname,
      c.conkey,
      c.confkey,
      c.confdeltype,
      ref_nsp.nspname AS ref_schema,
      ref_tbl.relname AS ref_table,
      ref_att.attname AS ref_col
    FROM pg_catalog.pg_constraint c
    JOIN pg_catalog.pg_class tbl ON tbl.oid = c.conrelid
    JOIN pg_catalog.pg_namespace nsp ON nsp.oid = tbl.relnamespace
    JOIN pg_catalog.pg_attribute att ON att.attrelid = tbl.oid AND att.attnum = ANY(c.conkey)
    JOIN pg_catalog.pg_class ref_tbl ON ref_tbl.oid = c.confrelid
    JOIN pg_catalog.pg_namespace ref_nsp ON ref_nsp.oid = ref_tbl.relnamespace
    LEFT JOIN pg_catalog.pg_attribute ref_att ON ref_att.attrelid = c.confrelid AND ref_att.attnum = c.confkey[1]
    WHERE c.contype = 'f'
      AND nsp.nspname = 'public'
      AND tbl.relname = 'buses'
      AND att.attname = 'driver_id'
  LOOP
    v_fk_count := v_fk_count + 1;
    IF array_length(v_fk.conkey, 1) <> 1
      OR array_length(v_fk.confkey, 1) <> 1
      OR v_fk.ref_schema <> 'public'
      OR v_fk.ref_table <> 'profiles'
      OR v_fk.ref_col <> 'id'
    THEN
      RAISE EXCEPTION 'Migration aborted: existing buses.driver_id FK (%) references %.%.%, expected public.profiles.id',
        v_fk.conname, v_fk.ref_schema, v_fk.ref_table, v_fk.ref_col;
    END IF;
    IF v_fk.confdeltype <> 'n' THEN
      RAISE EXCEPTION 'Migration aborted: existing buses.driver_id FK (%) has confdeltype=%, expected ON DELETE SET NULL (n)',
        v_fk.conname, v_fk.confdeltype;
    END IF;
  END LOOP;

  IF v_fk_count = 0 THEN
    ALTER TABLE public.buses
      ADD CONSTRAINT buses_driver_id_fkey
      FOREIGN KEY (driver_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;

  IF EXISTS (SELECT 1 FROM public.buses WHERE registration IS NOT NULL GROUP BY registration HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: duplicate non-null values found in public.buses.registration';
  END IF;
  IF EXISTS (SELECT 1 FROM public.buses WHERE driver_id IS NOT NULL GROUP BY driver_id HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: duplicate non-null values found in public.buses.driver_id';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_buses_driver_id
  ON public.buses(driver_id) WHERE driver_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_buses_registration
  ON public.buses(registration) WHERE registration IS NOT NULL;

CREATE OR REPLACE FUNCTION public.validate_bus_driver_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NEW.driver_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = NEW.driver_id AND role = 'driver'
    ) THEN
      RAISE EXCEPTION 'buses.driver_id (%) must reference a profile with role = driver', NEW.driver_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_buses_validate_driver_role ON public.buses;
CREATE TRIGGER trg_buses_validate_driver_role
  BEFORE INSERT OR UPDATE OF driver_id ON public.buses
  FOR EACH ROW EXECUTE FUNCTION public.validate_bus_driver_role();

-- 3. Extend public.trips + backfill trip_date + in-migration active-trip guards
ALTER TABLE public.trips
  ADD COLUMN IF NOT EXISTS is_full BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS trip_date DATE,
  ADD COLUMN IF NOT EXISTS trip_code TEXT;

UPDATE public.trips
SET trip_date = COALESCE(
  (start_time AT TIME ZONE 'Asia/Kolkata')::date,
  (created_at AT TIME ZONE 'Asia/Kolkata')::date
)
WHERE trip_date IS NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.trips WHERE trip_date IS NULL) THEN
    RAISE EXCEPTION 'Migration aborted: trips.trip_date contains NULL rows after backfill';
  END IF;
  IF EXISTS (SELECT 1 FROM public.trips WHERE status IN ('approved', 'active') AND (bus_id IS NULL OR driver_id IS NULL)) THEN
    RAISE EXCEPTION 'Migration aborted: approved/active trips contain NULL bus_id or driver_id';
  END IF;
  IF EXISTS (SELECT 1 FROM public.trips WHERE status IN ('approved', 'active') GROUP BY bus_id HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: multiple approved/active trips found for the same bus_id';
  END IF;
  IF EXISTS (SELECT 1 FROM public.trips WHERE status IN ('approved', 'active') GROUP BY driver_id HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Migration aborted: multiple approved/active trips found for the same driver_id';
  END IF;
END $$;

ALTER TABLE public.trips
  ALTER COLUMN trip_date SET DEFAULT (NOW() AT TIME ZONE 'Asia/Kolkata')::date,
  ALTER COLUMN trip_date SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_trips_trip_code
  ON public.trips(trip_code) WHERE trip_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_trips_driver_date_status
  ON public.trips(driver_id, trip_date, status);
CREATE UNIQUE INDEX IF NOT EXISTS uniq_trips_active_bus
  ON public.trips(bus_id) WHERE status IN ('approved', 'active');
CREATE UNIQUE INDEX IF NOT EXISTS uniq_trips_active_driver
  ON public.trips(driver_id) WHERE status IN ('approved', 'active');

COMMIT;
