# 4. Photos in PostgreSQL

**Status:** accepted

## Context

A repair can rarely be judged from words, so clients send up to three photos. They can show someone's home, so they need the same care as the message.

## Decision

The browser reduces each photo to a JPEG of at most 700 KB, which also removes the place where it was taken. The API stores it in PostgreSQL, in a table of its own, and only shows it to the studio.

## Consequences

- An enquiry and its photos are saved and deleted together, and one backup has everything.
- The database grows by up to 2 MB for each enquiry. With thousands of them, a file store would be a better place.
- A client that is not the site has to send JPEG files.
