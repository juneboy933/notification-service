import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/database.js';
import notificationRoute from './routes/notificationRoute.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT;

// Middlewares
app.use(express.json());

// Routes
app.use('/notifications', notificationRoute);

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    })
});
