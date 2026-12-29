CREATE INDEX leads_status_newest ON leads (status, created_at DESC, id DESC);
