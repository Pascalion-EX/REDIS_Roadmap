import express from 'express';
import 'dotenv/config';
import mongoose from 'mongoose';
import redis, {connectRedis} from './config/redis.js';
import { connectMongo } from './config/mongo.js';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
app.get('/', (req,res) => {
    res.json({
        message: "REDIS COURSE API"
    });
});

async function startServer() {
    try {
        await connectMongo();
        await connectRedis();
        app.listen(PORT, () =>{
            console.log(
                `Server is running on port ${PORT}`
            );
        });
    } catch (error) {
        console.error('Startup failed:', error.message);
        process.exit(1);
    }
}

app.get('/test/redis', async (req, res) =>{
    try {
        await redis.set(
            'course:message',
            'Hello from Redis'
        );
        const value = await redis.get(
            'course:message'
        );
        res.json({
            success: true,
            value: value
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            message: 'Redis operation failed'
        });
    }
});

app.get('/health/redis', async (req,res) =>{
    try {
        const result = await redis.ping();
        res.json({
            Service: "redis",
            status: "healthy",
            response: result
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            message: "REDIS HEALTH CHECK FAILED!"
        });
    }
});
app.post('/visits', async (req,res) =>{
    try {
        const visits = await redis.incr('website:visits');
        res.json({
            visits:visits
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            message: "Redis Visiting counter failed"
        });
    }
});
app.get('/visits', async (req,res)=>{
    try {
        const visitors = await redis.get('website:visits');
        res.json({
            visitors:visitors
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            message: "REDIS VISITOR COUNTER IS DEAD"
        });
    }
});
app.post('/test/expiration', async (req,res) => {
    try {
       const course =  await redis.set('course','temp',{EX:30});
        res.json({
            course:course
        });
    } catch (error) {
        res.status(503).json({
            success:false,
            message: "TEMP failed"
        });
    }
});
startServer();