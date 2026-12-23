-- One row per account deletion request. The email exists only while a request is open; a closed row identifies nobody.
CREATE TABLE deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text NOT NULL UNIQUE,
  user_id uuid REFERENCES users ON DELETE SET NULL,
  email text,
  lang text NOT NULL DEFAULT 'ar' CHECK (lang IN ('ar', 'fr', 'en')),
  source text NOT NULL CHECK (source IN ('app', 'web')),
  -- How ownership was proven: the password, a code sent by email, or a check by a Super Admin.
  method text CHECK (method IN ('password', 'code', 'manual')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
  reason text,
  code_hash text,
  attempts int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  CHECK (status IN ('pending', 'processing') OR (email IS NULL AND closed_at IS NOT NULL))
);
CREATE INDEX deletion_requests_open ON deletion_requests (email) WHERE status = 'pending';
CREATE INDEX deletion_requests_created ON deletion_requests (created_at DESC);
