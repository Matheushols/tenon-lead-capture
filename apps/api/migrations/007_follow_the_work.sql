ALTER TYPE lead_status ADD VALUE 'quoted';
ALTER TYPE lead_status ADD VALUE 'in_workshop';
ALTER TYPE lead_status ADD VALUE 'finished';
ALTER TYPE lead_status ADD VALUE 'declined';

ALTER TABLE leads
    ADD COLUMN quote integer CHECK (quote BETWEEN 0 AND 10000000),
    ADD COLUMN notes varchar(4000) NOT NULL DEFAULT '';

COMMENT ON COLUMN leads.quote IS 'In pence';
