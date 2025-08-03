import { connectToDatabase } from '@/lib/mongodb'
import mongoose from 'mongoose'

interface OldMaterial {
  _id: mongoose.Types.ObjectId
  name: string
  unit?: string
  description?: string
  materialGroupId: mongoose.Types.ObjectId
  suppliers: Array<{
    _id: mongoose.Types.ObjectId
    name: string
  }>
}

interface OldSupplier {
  _id: mongoose.Types.ObjectId
  name: string
  make?: string
  rate?: string
  discount?: string
  createdAt?: Date
  [key: string]: any
}

interface OldMaterialGroup {
  _id: mongoose.Types.ObjectId
  name: string
  createdAt?: Date
}

async function migrateData() {
  console.log('Starting migration...')
  
  try {
    // Connect to the database
    await connectToDatabase()
    const db = mongoose.connection.db
    
    // Get all collections
    const materialGroups = await db.collection('materialgroups').find({}).toArray() as OldMaterialGroup[]
    const materials = await db.collection('materials').find({}).toArray() as OldMaterial[]
    const suppliers = await db.collection('suppliers').find({}).toArray() as OldSupplier[]
    
    console.log('Found existing data:')
    console.log(`Material Groups: ${materialGroups.length}`)
    console.log(`Materials: ${materials.length}`)
    console.log(`Suppliers: ${suppliers.length}`)
    
    // Create new collections
    const itemGroupsCollection = db.collection('itemgroups')
    const newSuppliersCollection = db.collection('suppliers_new')
    
    // Create a map to store supplier references
    const supplierMap = new Map<string, mongoose.Types.ObjectId>()
    
    // First, migrate suppliers and their items
    for (const supplier of suppliers) {
      const supplierMaterials = await db.collection('materials')
        .find({ 'suppliers._id': supplier._id })
        .toArray() as OldMaterial[]
      
      const items = supplierMaterials.map(material => ({
        name: material.name,
        make: supplier.make || '',
        rate: parseFloat(supplier.rate || '0') || 0,
        discount: parseFloat(supplier.discount || '0') || 0,
        unit: material.unit || 'pcs',
        description: material.description
      }))
      
      const { make, rate, discount, ...supplierData } = supplier
      
      const newSupplier = {
        ...supplierData,
        items,
        updatedAt: new Date(),
        createdAt: supplier.createdAt || new Date()
      }
      
      const result = await newSuppliersCollection.insertOne(newSupplier)
      supplierMap.set(supplier._id.toString(), result.insertedId)
    }
    
    // Then, migrate material groups to item groups
    for (const group of materialGroups) {
      const groupMaterials = await db.collection('materials')
        .find({ materialGroupId: group._id })
        .toArray() as OldMaterial[]
      
      const supplierIds = groupMaterials.reduce((acc: Set<mongoose.Types.ObjectId>, material: OldMaterial) => {
        material.suppliers.forEach(supplier => {
          const newId = supplierMap.get(supplier._id.toString())
          if (newId) acc.add(newId)
        })
        return acc
      }, new Set<mongoose.Types.ObjectId>())
      
      const newGroup = {
        name: group.name,
        suppliers: Array.from(supplierIds.values()),
        createdAt: group.createdAt || new Date(),
        updatedAt: new Date()
      }
      
      await itemGroupsCollection.insertOne(newGroup)
    }
    
    console.log('Migration completed successfully!')
    console.log('Please verify the data in the new collections before removing old ones.')
    
  } catch (error) {
    console.error('Migration failed:', error)
  } finally {
    await mongoose.disconnect()
  }
}

// Run the migration
migrateData() 