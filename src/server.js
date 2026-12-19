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

startServer();