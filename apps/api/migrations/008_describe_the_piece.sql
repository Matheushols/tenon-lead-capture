ALTER TABLE leads ADD COLUMN piece varchar(20) NOT NULL DEFAULT 'other';

-- Photos leave with their enquiry, because they can show someone's home.
CREATE TABLE lead_photos (
    lead_id   uuid     NOT NULL REFERENCES leads ON DELETE CASCADE,
    position  smallint NOT NULL,
    content   bytea    NOT NULL,
    PRIMARY KEY (lead_id, position)
);
