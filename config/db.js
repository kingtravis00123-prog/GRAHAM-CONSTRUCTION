// ==========================================================
// config/db.js
// Handles the MongoDB connection.
//
// Design decision: the site must run perfectly with ZERO
// database configured (great for quick demos / client previews).
// If MONGO_ENABLED=false or no MONGODB_URI is set, we simply
// skip the connection and the contact controller falls back to
// logging + emailing submissions instead of persisting them.
// ==========================================================

import mongoose from 'mongoose';

export const connectDB = async () => {
  const mongoEnabled = process.env.MONGO_ENABLED === 'true';

  if (!mongoEnabled) {
    console.log('ℹ️  MongoDB disabled (MONGO_ENABLED=false) — running in stateless mode.');
    return null;
  }

  if (!process.env.MONGODB_URI) {
    console.warn('⚠️  MONGO_ENABLED is true but MONGODB_URI is missing. Skipping DB connection.');
    return null;
  }

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);
    console.warn('⚠️  Continuing without a database. Contact form submissions will be logged only.');
    return null;
  }
};

export default connectDB;
