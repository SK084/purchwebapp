const { MongoClient } = require('mongodb');

async function seedMaterialGroups() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/webapp1';
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db('webapp1');
    const collection = db.collection('materialgroups');

    // Drop existing collection to prevent duplicates
    await collection.drop().catch(() => console.log('Collection does not exist, skipping drop'));

    // Categorized material groups
    const materialGroups = [
      // Production Materials
      { name: 'Raw Materials - Metals', category: 'Production Materials', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Raw Materials - Plastics', category: 'Production Materials', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Raw Materials - Textiles', category: 'Production Materials', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Chemicals & Compounds', category: 'Production Materials', createdAt: new Date(), updatedAt: new Date() },
      
      // Packaging & Storage
      { name: 'Primary Packaging', category: 'Packaging & Storage', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Secondary Packaging', category: 'Packaging & Storage', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Shipping Materials', category: 'Packaging & Storage', createdAt: new Date(), updatedAt: new Date() },
      
      // Equipment & Machinery
      { name: 'Production Machinery', category: 'Equipment & Machinery', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Testing Equipment', category: 'Equipment & Machinery', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Material Handling Equipment', category: 'Equipment & Machinery', createdAt: new Date(), updatedAt: new Date() },
      
      // Maintenance & Repairs
      { name: 'Spare Parts', category: 'Maintenance & Repairs', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Tools & Accessories', category: 'Maintenance & Repairs', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Maintenance Supplies', category: 'Maintenance & Repairs', createdAt: new Date(), updatedAt: new Date() },
      
      // Safety & Protection
      { name: 'Personal Protective Equipment', category: 'Safety & Protection', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Safety Devices', category: 'Safety & Protection', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Emergency Equipment', category: 'Safety & Protection', createdAt: new Date(), updatedAt: new Date() },
      
      // Office & IT
      { name: 'Office Supplies', category: 'Office & IT', createdAt: new Date(), updatedAt: new Date() },
      { name: 'IT Equipment', category: 'Office & IT', createdAt: new Date(), updatedAt: new Date() },
      { name: 'Electronics', category: 'Office & IT', createdAt: new Date(), updatedAt: new Date() }
    ];

    // Insert material groups
    const result = await collection.insertMany(materialGroups);
    console.log(`${result.insertedCount} material groups inserted`);

  } catch (error) {
    console.error('Error seeding material groups:', error);
    throw error;
  } finally {
    await client.close();
    console.log('Disconnected from MongoDB');
  }
}

seedMaterialGroups().catch(console.error); 