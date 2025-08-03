const mongoose = require('mongoose');
require('dotenv').config();

// MongoDB connection URI
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/webapp1';

// Connect to MongoDB
async function connectMongo() {
  try {
    console.log('Connecting to MongoDB...');
    const connection = await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB successfully');
    return connection;
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
}

// List all collections in the database
async function listCollections(db) {
  console.log('\nListing all collections:');
  const collections = await db.listCollections().toArray();
  const collectionNames = collections.map(c => c.name);
  console.log(collectionNames.join(', '));
  return collectionNames;
}

// List all indexes in a collection
async function listIndexes(db, collectionName) {
  console.log(`\nIndexes for collection ${collectionName}:`);
  const collection = db.collection(collectionName);
  const indexes = await collection.indexes();
  
  indexes.forEach(index => {
    const isUnique = index.unique ? 'UNIQUE' : 'non-unique';
    console.log(`  - ${index.name}: ${JSON.stringify(index.key)} (${isUnique})`);
  });
  
  return indexes;
}

// Find and log duplicate invoice numbers
async function findDuplicateInvoices(db) {
  console.log('\nChecking for duplicate or null invoice numbers:');
  const collection = db.collection('proformainvoices');
  
  // Find any invoices with null invoiceNumber or invoiceNo
  const nullInvoices = await collection.find({
    $or: [
      { invoiceNumber: null },
      { invoiceNumber: '' },
      { invoiceNo: null },
      { invoiceNo: '' }
    ]
  }).toArray();
  
  console.log(`Found ${nullInvoices.length} invoices with null/empty invoice numbers`);
  
  if (nullInvoices.length > 0) {
    console.log('Sample of invoices with null values:');
    nullInvoices.slice(0, 3).forEach(inv => {
      console.log(`  ID: ${inv._id}, invoiceNumber: ${inv.invoiceNumber}, invoiceNo: ${inv.invoiceNo}`);
    });
  }
  
  // Look for duplicate invoiceNumbers and invoiceNos
  const aggregateInvoiceNumber = await collection.aggregate([
    { $match: { invoiceNumber: { $ne: null, $ne: '' } } },
    { $group: { _id: "$invoiceNumber", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $sort: { count: -1 } }
  ]).toArray();
  
  const aggregateInvoiceNo = await collection.aggregate([
    { $match: { invoiceNo: { $ne: null, $ne: '' } } },
    { $group: { _id: "$invoiceNo", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $sort: { count: -1 } }
  ]).toArray();
  
  console.log(`Found ${aggregateInvoiceNumber.length} duplicate invoiceNumber values`);
  console.log(`Found ${aggregateInvoiceNo.length} duplicate invoiceNo values`);
  
  return {
    nullInvoices,
    duplicateInvoiceNumbers: aggregateInvoiceNumber,
    duplicateInvoiceNos: aggregateInvoiceNo
  };
}

// Drop any unique indexes on invoiceNumber or invoiceNo
async function dropUniqueIndexes(db, collectionName) {
  const collection = db.collection(collectionName);
  const indexes = await collection.indexes();
  
  console.log(`\nDropping unique indexes for collection ${collectionName}...`);
  
  for (const index of indexes) {
    // Skip the _id index which is built-in
    if (index.name === '_id_') continue;
    
    // If index has unique property or includes invoiceNumber/invoiceNo, drop it
    if (index.unique || 
        JSON.stringify(index.key).includes('invoiceNumber') || 
        JSON.stringify(index.key).includes('invoiceNo') ||
        index.name.includes('invoiceNumber') ||
        index.name.includes('invoiceNo')) {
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

// Fix any null invoiceNumber values with auto-generated values
async function fixNullInvoiceNumbers(db) {
  const collection = db.collection('proformainvoices');
  console.log('\nFixing null invoice numbers...');
  
  // Find invoices with null/empty invoiceNumber 
  const nullInvoices = await collection.find({
    $or: [
      { invoiceNumber: null },
      { invoiceNumber: '' }
    ]
  }).toArray();
  
  console.log(`Found ${nullInvoices.length} invoices with null/empty invoiceNumber`);
  
  // Generate new invoice numbers with timestamp to ensure uniqueness
  let updateCount = 0;
  
  for (const invoice of nullInvoices) {
    const timestamp = Date.now();
    const randomPart = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const emergencyInvoiceNo = `IPI-FIX-${timestamp}-${randomPart}`;
    
    try {
      await collection.updateOne(
        { _id: invoice._id },
        { 
          $set: { 
            invoiceNumber: emergencyInvoiceNo,
            // Also update invoiceNo if it exists and is null
            ...(invoice.hasOwnProperty('invoiceNo') && !invoice.invoiceNo ? { invoiceNo: emergencyInvoiceNo } : {})
          } 
        }
      );
      updateCount++;
      console.log(`  Updated invoice ${invoice._id} with new number: ${emergencyInvoiceNo}`);
    } catch (error) {
      console.error(`  Error updating invoice ${invoice._id}:`, error.message);
    }
  }
  
  console.log(`✓ Updated ${updateCount} out of ${nullInvoices.length} invoices with null invoice numbers`);
}

// Re-create non-unique indexes
async function recreateNonUniqueIndexes(db, collectionName) {
  const collection = db.collection(collectionName);
  console.log(`\nCreating non-unique indexes for ${collectionName}...`);
  
  try {
    // Create non-unique index for invoiceNumber
    await collection.createIndex({ invoiceNumber: 1 }, { unique: false });
    console.log('  ✓ Created non-unique index on invoiceNumber');
    
    // Create non-unique index for invoiceNo if it exists in documents
    const hasInvoiceNo = await collection.findOne({ invoiceNo: { $exists: true } });
    if (hasInvoiceNo) {
      await collection.createIndex({ invoiceNo: 1 }, { unique: false });
      console.log('  ✓ Created non-unique index on invoiceNo');
    }
    
    // Create other useful indexes
    await collection.createIndex({ purchaseOrder: 1 });
    console.log('  ✓ Created index on purchaseOrder');
    
    await collection.createIndex({ status: 1 });
    console.log('  ✓ Created index on status');
    
    await collection.createIndex({ invoiceDate: 1 });
    console.log('  ✓ Created index on invoiceDate');
  } catch (error) {
    console.error('  ✗ Error creating indexes:', error.message);
  }
}

// Main function
async function main() {
  let connection;
  try {
    connection = await connectMongo();
    const db = connection.connection.db;
    
    // List all collections
    const collections = await listCollections(db);
    
    // Process ProformaInvoice collection
    const proformaCollection = 'proformainvoices';
    if (collections.includes(proformaCollection)) {
      // Step 1: List current indexes
      await listIndexes(db, proformaCollection);
      
      // Step 2: Find duplicate or null invoices
      await findDuplicateInvoices(db);
      
      // Step 3: Drop unique indexes
      await dropUniqueIndexes(db, proformaCollection);
      
      // Step 4: Fix null invoice numbers
      await fixNullInvoiceNumbers(db);
      
      // Step 5: Recreate non-unique indexes
      await recreateNonUniqueIndexes(db, proformaCollection);
      
      // Step 6: List indexes again to confirm changes
      await listIndexes(db, proformaCollection);
      
      console.log('\n✅ Database fix completed successfully!');
    } else {
      console.log(`Collection ${proformaCollection} not found.`);
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    if (connection) {
      await mongoose.disconnect();
      console.log('MongoDB disconnected');
    }
  }
}

// Run the script
main(); 