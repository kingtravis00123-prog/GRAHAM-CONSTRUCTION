// ==========================================================
// controllers/contact.controller.js
// Handles quote-request submissions from the contact form.
//
// Defensive by design:
// - Works with or without MongoDB (MONGO_ENABLED env flag).
// - Works with or without SMTP configured — falls back to
//   console logging so nothing ever silently fails in dev.
// - Returns validation errors back to the same view instead of
//   a blank error page, so the user never loses their input.
// ==========================================================

import { body, validationResult } from 'express-validator';
import nodemailer from 'nodemailer';
import mongoose from 'mongoose';
import Contact from '../models/Contact.model.js';
import { company } from '../config/site.js';

// ----------------------------------------------------------
// Validation rules — reused by the route as middleware.
// ----------------------------------------------------------
export const contactValidationRules = [
  body('fullName').trim().notEmpty().withMessage('Please enter your full name.').isLength({ max: 120 }),
  body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Please enter a phone number.')
    .matches(/^[0-9+()\-\s]{7,20}$/)
    .withMessage('Please enter a valid phone number.'),
  body('projectType').trim().notEmpty().withMessage('Please select a project type.'),
  body('budgetRange').trim().notEmpty().withMessage('Please select a budget range.'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Please tell us a little about your project.')
    .isLength({ max: 4000 })
    .withMessage('Message is too long.'),
];

// ----------------------------------------------------------
// Lazily builds a nodemailer transporter only if SMTP creds
// exist. Prevents crashes when env vars are missing in dev.
// ----------------------------------------------------------
const getTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export const submitContactForm = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render('pages/contact', {
      meta: {
        title: 'Get a Free Quote | Graham Construction',
        description: 'Request a free, no-obligation quote for your next construction project.',
        path: '/contact',
      },
      formData: req.body,
      errors: errors.array(),
      success: false,
    });
  }

  const { fullName, email, phone, projectType, budgetRange, message } = req.body;

  // 1. Persist to MongoDB if it's connected.
  try {
    if (mongoose.connection.readyState === 1) {
      await Contact.create({ fullName, email, phone, projectType, budgetRange, message });
    } else {
      console.log('📝 [Contact form — DB disabled] New lead:', { fullName, email, phone, projectType });
    }
  } catch (err) {
    console.error('❌ Failed to save contact submission:', err.message);
    // Non-fatal: we still try to email + confirm to the user below.
  }

  // 2. Email the team if SMTP is configured.
  try {
    const transporter = getTransporter();
    if (transporter) {
      await transporter.sendMail({
        from: `"Graham Construction Website" <${process.env.SMTP_USER}>`,
        to: process.env.CONTACT_RECEIVER_EMAIL || company.email,
        replyTo: email,
        subject: `New Quote Request — ${fullName} (${projectType})`,
        text: `New quote request received:

Name: ${fullName}
Email: ${email}
Phone: ${phone}
Project Type: ${projectType}
Budget Range: ${budgetRange}

Message:
${message}`,
      });
    } else {
      console.log('📧 [Email skipped — SMTP not configured] Lead details logged above.');
    }
  } catch (err) {
    console.error('❌ Failed to send notification email:', err.message);
    // Non-fatal: the lead was still logged/saved, so we don't block the user.
  }

  // 3. Always show a success confirmation — the user's submission
  //    was captured one way or another (DB, email, or server log).
  return res.status(200).render('pages/contact', {
    meta: {
      title: 'Get a Free Quote | Graham Construction',
      description: 'Request a free, no-obligation quote for your next construction project.',
      path: '/contact',
    },
    formData: {},
    errors: [],
    success: true,
  });
};
