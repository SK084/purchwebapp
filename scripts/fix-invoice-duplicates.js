// Script to clean up database indexes and debug duplicate invoice issues
// Run with: node scripts/fix-invoice-duplicates.js

const mongoose = require('mongoose');
const { MongoClient } = require('mongodb');

// MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/webapp1';

async function connectMongo() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected successfully');
    return mongoose.connection;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

async function listCollections(db) {
  const collections = await db.listCollections().toArray();
  console.log('\nCollections in database:');
  collections.forEach(collection => {
    console.log(`- ${collection.name}`);
  });
  return collections.map(c => c.name);
}

async function listIndexes(db, collectionName) {
  const collection = db.collection(collectionName);
  const indexes = await collection.indexes();
  
  console.log(`\nIndexes for collection ${collectionName}:`);
  indexes.forEach(index => {
    console.log(`- ${JSON.stringify(index.key)} (name: ${index.name}, unique: ${!!index.unique})`);
  });
  
  return indexes;
}

async function dropUniqueIndexes(db, collectionName) {
  const collection = db.collection(collectionName);
  const indexes = await collection.indexes();
  
  console.log(`\nDropping unique indexes for collection ${collectionName}...`);
  
  for (const index of indexes) {
    // Skip the _id index which is built-in
    if (index.name === '_id_') continue;
    
    // If index has unique property or includes invoiceNumber, drop it
    if (index.unique || 
        JSON.stringify(index.key).includes('invoiceNumber') || 
        index.name.includes('invoiceNumber')) {
      console.log(`  Dropping index: ${index.name}`);
      try {
        await collection.dropIndex(index.name);
        console.log(`  ✓ Index ${index.name} dropped successfully`);
      } catch (error) {
        console.error(`  ✗ Error dropping index ${index.name}:`, error.message);
      }
    }
  }
}

async function findDuplicateInvoices(db) {
  const collection = db.collection('proformainvoices');
  
  console.log('\nChecking for duplicate invoice numbers...');
  
  // Find all invoices
  const invoices = await collection.find({}).toArray();
  console.log(`Total invoices: ${invoices.length}`);
  
  // Group invoices by invoice number
  const invoiceGroups = {};
  for (const invoice of invoices) {
    const invoiceNo = invoice.invoiceNumber;
    if (!invoiceGroups[invoiceNo]) {
      invoiceGroups[invoiceNo] = [];
    }
    invoiceGroups[invoiceNo].push(invoice);
  }
  
  // Get duplicates (groups with more than one invoice)
  const duplicates = Object.entries(invoiceGroups)
    .filter(([_, group]) => group.length > 1)
    .map(([invoiceNo, group]) => ({ invoiceNo, count: group.length, invoices: group }));
  
  if (duplicates.length === 0) {
    console.log('No duplicate invoice numbers found.');
  } else {
    console.log(`Found ${duplicates.length} duplicate invoice number groups:`);
    for (const dup of duplicates) {
      console.log(`- Invoice number "${dup.invoiceNo}" appears ${dup.count} times`);
      // Print details about each duplicate
      for (const inv of dup.invoices) {
        console.log(`  * ID: ${inv._id}, PO: ${inv.purchaseOrder}, Date: ${inv.invoiceDate}, Amount: ${inv.amount}`);
      }
    }
  }
}

async function main() {
  let connection;
  try {
    connection = await connectMongo();
    const db = connection.db;
    
    // List all collections
    const collections = await listCollections(db);
    
    // Process ProformaInvoice collection
    const proformaCollection = 'proformainvoices';
    if (collections.includes(proformaCollection)) {
      // List all indexes
      await listIndexes(db, proformaCollection);
      
      // Find duplicate invoices
      await findDuplicateInvoices(db);
      
      // Drop unique indexes
      await dropUniqueIndexes(db, proformaCollection);
      
      // List indexes again to confirm they're gone
      await listIndexes(db, proformaCollection);
    } else {
      console.log(`Collection ${proformaCollection} not found.`);
    }
    
    // Check indexes on purchase orders too
    const poCollection = 'purchaseorders';
    if (collections.includes(poCollection)) {
      await listIndexes(db, poCollection);
    }
    
    console.log('\n✅ Database check and cleanup completed successfully!');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    if (connection) {
      await mongoose.disconnect();
      console.log('MongoDB disconnected');
    }
  }
}

main(); 