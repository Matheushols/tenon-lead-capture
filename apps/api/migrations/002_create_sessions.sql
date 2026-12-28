CREATE TABLE sessions (
    token_hash  char(64)    PRIMARY KEY,
    expires_at  timestamptz NOT NULL
);
