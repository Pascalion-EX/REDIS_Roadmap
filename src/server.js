import express from 'express';
import 'dotenv/config';
import redis, {connectRedis} from './config/redis.js';
import { connectMongo } from './config/mongo.js';
import lessonRoutes from './routes/lessonRoutes.js';

const app = express();
app.use(express.json());
app.use('/api/lessons', lessonRoutes);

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
};
startServer();
