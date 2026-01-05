import { Queue } from "bullmq";
import redisConnection from "../config/redis.js";

export const notificationQueue = new Queue("notifications", {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000,
        },
        removeOnComplete: true,
        removeOnFail: false,
    }
});

const jobs = await notificationQueue.getJobs(['waiting', 'active', 'completed', 'failed']);
console.log(jobs);