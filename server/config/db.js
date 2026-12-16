const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const allowMemory = process.env.USE_IN_MEMORY_MONGO !== 'false';

  if (uri && process.env.USE_IN_MEMORY_MONGO !== 'true') {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      console.log(`[mongo] Connected to ${uri}`);
      return { mode: 'external', uri };
    } catch (err) {
      if (!allowMemory) throw err;
      console.warn(`[mongo] Could not connect to ${uri} (${err.message}). Starting in-memory MongoDB...`);
    }
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri('theartz');
  await mongoose.connect(memUri);
  console.log(`[mongo] Connected to in-memory MongoDB at ${memUri}`);
  return { mode: 'memory', uri: memUri };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
