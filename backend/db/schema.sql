CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  slot VARCHAR(30) NOT NULL,
  glucose_value INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT readings_slot_valid
    CHECK (slot IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner')),
  CONSTRAINT readings_glucose_valid
    CHECK (glucose_value BETWEEN 40 AND 600),
  CONSTRAINT readings_user_date_slot_unique
    UNIQUE (user_id, reading_date, slot)
);

-- The unique constraint above already indexes (user_id, reading_date, slot),
-- which also supports lookups by user and date.
CREATE INDEX IF NOT EXISTS readings_user_id_idx ON readings (user_id);
