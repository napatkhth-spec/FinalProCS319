-- Refuse to create the case-insensitive constraint if existing accounts collide.
-- This check is read-only; it never deletes or changes user rows.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.users
    GROUP BY lower(btrim("email"))
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot add users_email_lower_trim_key: normalized duplicate emails exist';
  END IF;
END $$;

CREATE UNIQUE INDEX "users_email_lower_trim_key"
  ON public.users (lower(btrim("email")));
