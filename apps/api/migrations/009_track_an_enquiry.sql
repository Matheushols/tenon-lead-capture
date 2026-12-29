-- The first twelve characters of a version 4 UUID are all random.
ALTER TABLE leads ADD COLUMN tracking_code char(12) NOT NULL UNIQUE
    DEFAULT upper(left(replace(gen_random_uuid()::text, '-', ''), 12));
