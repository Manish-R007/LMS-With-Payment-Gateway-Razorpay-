// routes/payment.routes.js
import express from "express";
import { createRazorpayOrder, verifyPayment } from "../controllers/razorpay.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";

const router = express.Router();

// All routes require authentication
router.use(isAuthenticated);

router.post('/create-order', createRazorpayOrder);
router.post('/verify', verifyPayment);

export default router;