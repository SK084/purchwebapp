const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/material-procurement';

// Define the MaterialGroup schema directly in the script
const materialGroupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true
    }
  },
  {
    timestamps: true,
    collection: 'materialgroups'
  }
);

// Create compound index for unique names within categories
materialGroupSchema.index({ name: 1, category: 1 }, { unique: true });

const MaterialGroup = mongoose.models.MaterialGroup || mongoose.model('MaterialGroup', materialGroupSchema);

const INITIAL_MATERIAL_GROUPS = [
  // Production Materials
  { name: 'Metals', category: 'Production Materials' },
  { name: 'Plastics', category: 'Production Materials' },
  { name: 'Textiles', category: 'Production Materials' },
  { name: 'Chemicals', category: 'Production Materials' },
  
  // Packaging & Storage
  { name: 'Primary Packaging', category: 'Packaging & Storage' },
  { name: 'Secondary Packaging', category: 'Packaging & Storage' },
  { name: 'Shipping Materials', category: 'Packaging & Storage' },
  
  // Equipment & Machinery
  { name: 'Production Equipment', category: 'Equipment & Machinery' },
  { name: 'Testing Equipment', category: 'Equipment & Machinery' },
  { name: 'Material Handling', category: 'Equipment & Machinery' },
  
  // Maintenance & Repairs
  { name: 'Spare Parts', category: 'Maintenance & Repairs' },
  { name: 'Tools', category: 'Maintenance & Repairs' },
  { name: 'Maintenance Supplies', category: 'Maintenance & Repairs' },
  
  // Safety & Protection
  { name: 'PPE', category: 'Safety & Protection' },
  { name: 'Safety Devices', category: 'Safety & Protection' },
  { name: 'Emergency Equipment', category: 'Safety & Protection' },
  
  // Office & IT
  { name: 'Office Supplies', category: 'Office & IT' },
  { name: 'IT Equipment', category: 'Office & IT' },
  { name: 'Electronics', category: 'Office & IT' }
];

async function seedMaterialGroups() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to database');

    // Clear existing material groups
    console.log('Clearing existing material groups...');
    await MaterialGroup.deleteMany({});
    console.log('Cleared existing material groups');

    // Insert new material groups
    console.log('Inserting material groups...');
    const result = await MaterialGroup.insertMany(INITIAL_MATERIAL_GROUPS);
    console.log(`Successfully seeded ${result.length} material groups`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding material groups:', error);
    process.exit(1);
  }
}

seedMaterialGroups(); 