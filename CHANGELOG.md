# Changes

## 2.0.0

**Breaking:** `PATCH /api/leads/:id` requires the `If-Match` header with the version of the enquiry, such as `If-Match: "1"`. Without it, the answer is `428`. When someone else changed the enquiry first, the answer is `412`, with the enquiry as it is now in `current`.

**The list has pages.** `GET /api/leads` returns 25 enquiries instead of 200, and accepts `status`, `limit` (up to 100) and `cursor`. `nextCursor` in the answer asks for the next page.

Also new:

- The same submission sent again is saved once, thanks to the `Idempotency-Key` header.
- Enquiries sent by bots are discarded, and each address can send 5 every 10 minutes.
- The table explains when someone else changed an enquiry, and shows its new status.
- The table can show only new or only contacted enquiries.
- An activity log records what happened to each enquiry, without personal data.
- `npm run leads:remove-old` removes enquiries older than 12 months.

To update, build the images again and start: `docker compose build`, then `docker compose up -d --wait`. The migrations are applied before the API starts, and no enquiry is lost.

## 1.0.0

Public form, admin table with sign-in, REST API and PostgreSQL.
