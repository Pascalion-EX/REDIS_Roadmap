import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";

process.env.REDIS_URL = process.env.TEST_REDIS_URL || "redis://127.0.0.1:6380";
const { default: redis } = await import("../src/config/redis.js");
const { readLessonCache, recordLessonMiss, invalidateLessonCache } = await import("../src/cache/lessonCache.js");

test("Redis caches each lesson on its third miss", { timeout: 5000 }, async (t) => {
    const first = { _id: new Types.ObjectId().toString(), title: "First" };
    const second = { _id: new Types.ObjectId().toString(), title: "Second" };
    const keys = [first, second].flatMap(({ _id }) => [
        `lesson:${_id}`, `lesson:${_id}:misses`, `lesson:${_id}:revision`
    ]);
    t.after(async () => {
        if (redis.isReady) await redis.del(keys);
        if (redis.isOpen) redis.destroy();
    });
    await redis.connect();

    async function miss(lesson) {
        const cache = await readLessonCache(lesson._id);
        assert.equal(cache.lesson, null);
        await recordLessonMiss(lesson, cache.revision);
    }

    await miss(first);
    await miss(second);
    await miss(first);
    await miss(first);
    assert.deepEqual((await readLessonCache(first._id.toUpperCase())).lesson, first);
    assert.equal((await readLessonCache(second._id)).lesson, null);
    assert.ok(await redis.ttl(`lesson:${first._id}`) > 0);
    assert.equal(await redis.get(`lesson:${first._id}:misses`), null);

    await t.test("invalidation clears both cached lessons and partial counts", async () => {
        await invalidateLessonCache(first._id);
        await invalidateLessonCache(second._id);
        await miss(first);
        await miss(second);
        await miss(second);
        assert.equal((await readLessonCache(second._id)).lesson, null);
    });

    await t.test("late reads cannot cache an earlier revision", async () => {
        const { revision } = await readLessonCache(first._id);
        await invalidateLessonCache(first._id);
        await Promise.all(Array.from({ length: 3 }, () => recordLessonMiss(first, revision)));
        assert.equal((await readLessonCache(first._id)).lesson, null);
        assert.equal(await redis.get(`lesson:${first._id}:misses`), null);
    });
});
