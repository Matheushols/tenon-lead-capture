-- No foreign key on purpose: an entry survives the deletion of its enquiry.
CREATE TABLE activity_log (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    lead_id      uuid        NOT NULL,
    action       varchar(30) NOT NULL,
    occurred_at  timestamptz NOT NULL DEFAULT now()
);
