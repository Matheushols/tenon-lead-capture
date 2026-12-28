ALTER TABLE leads
    ADD COLUMN idempotency_key uuid UNIQUE,
    ADD COLUMN content_hash    char(64);
