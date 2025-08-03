// Script to fix database indexes and clean up duplicates
require('dotenv').config();
const { execSync } = require('child_process');

// This ensures the MONGODB_URI from .env is loaded
process.env.MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/webapp1";

console.log('Running database repair script...');
console.log(`Using MongoDB URI: ${process.env.MONGODB_URI}`);

try {
  const output = execSync('node scripts/fix-invoice-duplicates.js');
  console.log(output.toString());
  console.log('Database repair completed successfully!');
} catch (error) {
  console.error('Error running repair script:', error.message);
  process.exit(1);
} 