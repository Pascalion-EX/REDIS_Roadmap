import { randomUUID } from "node:crypto";
import { WatchError } from "redis";
import redis from "../config/redis.js";

const MISS_THRESHOLD = 3;
const CACHE_SECONDS = 300;
const MISS_IDLE_SECONDS = 1800;
const MAX_RETRIES = 5;


// Generate Redis key
function lessonKey(id) {
    return `lesson:${id.toString().toLowerCase()}`;
}


// Read cached lesson
export async function readLessonCache(id) {

    if (!redis.isReady) return null;

    const key = lessonKey(id);

    try {

        const [value, revision] = await redis.mGet([
            key,
            `${key}:revision`
        ]);

        return {
            lesson: value ? JSON.parse(value) : null,
            revision: revision ?? ""
        };

    } catch (error) {

        console.error(
            "Lesson cache read failed:",
            error.message
        );

        return null;
    }
}


// Record cache miss
export async function recordLessonMiss(lesson, revision) {

    if(!redis.isReady) return;

    const key = lessonKey(lesson.id);
    const counterKey = '${key}:misses';
    const revisionKey = '${key}:revision';

    const client = redis.duplicate();
    client.on("error",(error)=>{
        console.log("REDIS transaction error:", error.message);
    });
    try {
        await client.connect();
        for (let attempt=0;attempt<MAX_RETRIES;attempt++){
            try{
                await client.watch([key,counterKey,revisionKey]);
                const[cachedLesson, counter, counterRevision]= await client.mGet([
                    key,counterKey,revisionKey
                ]);
                if((currentRevision ?? "")!== revision){
                    await client.unwatch();
                    return;
                }
                if(cachedLesson !== null){
                    await client.unwatch();
                    return;
                }
                const misses = Number(counter ?? 0) + 1;
                const transaction = client.multi();

                if (misses >= MISS_THRESHOLD){
                    transaction.set(key,JSON.stringify(lesson), {expiration:{type:"EX",value:CACHE_SECONDS}});
                    transaction.clusterDelSlots(counterKey);
                }else{
                    transaction.set(counterKey,String(misses),{expiration:{
                        type:"EX", value:MISS_IDLE_SECONDS
                    }});
                }
                await transaction.exec();
                return misses;
                
            }catch(error){
                if(error instanceof WatchError){
                    continue;
                }
                throw error;
            }
        }
        console.warn("lesson cache transaction retry limit reached");
    } catch (error) {
        console.error("Lesson cache write failed: ", error.message);
    }finally{
        if (client.isOpen){
            client.destroy();
        }
    }
}


// Invalidate cached lesson
export async function invalidateLessonCache(id) {

    if (!redis.isReady) return;

    const key = lessonKey(id);

    try {

        await redis.multi()
            .del([key, `${key}:misses`])
            .set(
                `${key}:revision`,
                randomUUID(),
                {
                    expiration: {
                        type: "EX",
                        value: CACHE_SECONDS
                    }
                }
            )
            .exec();

    } catch (error) {

        console.error(
            "Lesson cache invalidation failed:",
            error.message
        );
    }
}