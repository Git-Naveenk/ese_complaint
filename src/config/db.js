const mongoose = require('mongoose');

let cachedConnection = null;

async function connectDatabase() {
  if (cachedConnection) {
    return cachedConnection;
  }

  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set');
  }

  cachedConnection = mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  return cachedConnection;
}

module.exports = { connectDatabase };
