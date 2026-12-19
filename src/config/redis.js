import { createClient } from "redis";
import 'dotenv/config';

const redis= createClient({
    url: process.env.REDIS_URL
});
redis.on('error', (err) => {
    console.error('REDIS ERROR:', err.message);
});
redis.on('ready', ()=>{
    console.log('REDIS IS REEEEEADY');
});
redis.on('reconnecting', ()=>{
    console.log('REDIS IS RECONNECTING...');
});

export async function connectRedis(){
    await redis.connect();
}

export default redis;