CREATE TYPE lead_status AS ENUM ('new', 'contacted');

CREATE TABLE leads (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name        varchar(100)  NOT NULL CHECK (length(btrim(name)) > 0),
    email       varchar(254)  NOT NULL,
    message     varchar(2000) NOT NULL CHECK (length(message) >= 10),
    status      lead_status   NOT NULL DEFAULT 'new',
    created_at  timestamptz   NOT NULL DEFAULT now(),
    updated_at  timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX leads_newest ON leads (created_at DESC, id DESC);
