import { Redis } from "ioredis";
import dotenv from 'dotenv';

dotenv.config();

const redis_url = process.env.REDIS_URL;

if(!redis_url){
    throw new Error("REDIS_URL is not defined in environment variables");
}

const redisConnection = new Redis(redis_url, {
    maxRetriesPerRequest: null,
});

export default redisConnection;