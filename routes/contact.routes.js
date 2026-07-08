// ==========================================================
// routes/contact.routes.js
// POST route for the contact / quote-request form.
// Rate-limited to protect against spam/bot submissions.
// ==========================================================

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { contactValidationRules, submitContactForm } from '../controllers/contact.controller.js';

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 submissions per IP per window
  message: 'Too many submissions from this device. Please try again in a few minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/contact', contactLimiter, contactValidationRules, submitContactForm);

export default router;
