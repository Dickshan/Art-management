require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const { seedIfEmpty } = require('./seedData');

async function run() {
  await connectDB();
  const result = await seedIfEmpty(true);
  console.log('[seed] Completed:', result);
  await disconnectDB();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
