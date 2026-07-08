// ==========================================================
// models/Contact.model.js
// Schema for quote requests / contact form submissions.
//
// Kept intentionally lean and easy to extend — add fields like
// `status`, `assignedTo`, or `estimatedBudget` later without
// touching the controller logic that creates documents.
// ==========================================================

import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 32,
    },
    projectType: {
      type: String,
      enum: [
        'residential-construction',
        'commercial-construction',
        'renovation-remodeling',
        'architectural-design',
        'project-management',
        'other',
      ],
      default: 'other',
    },
    budgetRange: {
      type: String,
      enum: ['under-10m', '10m-50m', '50m-200m', '200m-plus', 'not-sure'],
      default: 'not-sure',
    },
    message: {
      type: String,
      required: [true, 'Project details are required'],
      trim: true,
      maxlength: 4000,
    },
    status: {
      type: String,
      enum: ['new', 'contacted', 'quoted', 'closed'],
      default: 'new',
    },
    source: {
      type: String,
      default: 'website-contact-form',
    },
  },
  { timestamps: true }
);

contactSchema.index({ createdAt: -1 });

const Contact = mongoose.model('Contact', contactSchema);

export default Contact;
