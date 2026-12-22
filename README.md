# REDIS_Roadmap
This is a course made for people diving into Dev-Ops and Redis.

## Lesson cache

Request `GET /api/lessons/:id` four times with the same lesson ID. The first three
responses show `X-Cache: MISS`. The third successful lookup stores the lesson in
Redis for five minutes. The fourth response shows `X-Cache: HIT` and skips MongoDB.
If Redis is unavailable during a read, the response shows `X-Cache: BYPASS`.

Each lesson has its own counter, which expires after one hour of inactivity.
Updates and deletes clear the counter and cached lesson. Listing lessons and
requesting missing IDs leave the counters unchanged.

Run `docker compose up -d redis` and then `npm test` to test the cache. The tests
use Redis on `127.0.0.1:6380` by default. Set `TEST_REDIS_URL` to use another instance.
