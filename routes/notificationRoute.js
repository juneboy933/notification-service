import express from 'express';
import {receiveNotification } from '../controller/notificationController.js';

const router = express.Router();

router.post('/', receiveNotification);

export default router;