import dbConnect from '@/lib/dbConnect'
import { MaterialGroup } from '@/models/MaterialGroup'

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
]

async function seedMaterialGroups() {
  try {
    console.log('Connecting to database...')
    await dbConnect()
    console.log('Connected to database')

    // Clear existing material groups
    console.log('Clearing existing material groups...')
    await MaterialGroup.deleteMany({})
    console.log('Cleared existing material groups')

    // Insert new material groups
    console.log('Inserting material groups...')
    const result = await MaterialGroup.insertMany(INITIAL_MATERIAL_GROUPS)
    console.log(`Successfully seeded ${result.length} material groups`)

    process.exit(0)
  } catch (error) {
    console.error('Error seeding material groups:', error)
    process.exit(1)
  }
}

seedMaterialGroups() 