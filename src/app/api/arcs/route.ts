import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import Arc, { IARC } from '@/models/Arc'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import fs from 'fs'
import { join } from 'path'
import mongoose, { Document, Model } from 'mongoose'
import SupplierModel from '@/models/Supplier'
import dbConnect from '@/lib/dbConnect'

interface ItemGroup {
  _id?: string
  name: string
  tempId: string
  suppliers: SupplierType[]
}

interface SupplierType {
  _id?: string
  name: string
  vendorName: string
  tempId: string
  items: ItemType[]
  address?: string
  city?: string
  state?: string
  country?: string
  typeOfMaterialSupply?: string[]
  authorizedBrands?: string[]
  terms?: {
    gst: string
    incoterms: string
    packagingAndForwarding: string
    delivery: string
    payment: string
  }
}

interface ItemType {
  _id?: string
  tempId: string
  name: string
  make?: string
  brand?: string
  unit?: string
  rate?: number
  discount?: number
  quantity?: number
  description?: string
}

interface ArcSupplierDetails {
  supplierName: string
  items: {
    materialName: string
    brandName: string
    uom: string
    quantity: number
    unitPrice: number
    discountPercentage: number
  }[]
  terms?: {
    gst?: string
    incoterms?: string
    packagingAndForwarding?: string
    delivery?: string
    payment?: string
  }
}

interface ArcData {
  materialGroup: string
  suppliers: ArcSupplierDetails[]
  validFrom: Date
  validTo: Date
  status: 'active' | 'expired'
  attachmentUrl?: string
  attachmentName?: string
}

interface ArcRequestData {
  materialGroup: string
  suppliers: {
    supplierName: string
    items: Array<{
      materialName: string
      brandName: string
      uom: string
      quantity: number
      unitPrice: number
      discountPercentage: number
    }>
    terms?: {
      gst?: string
      incoterms?: string
      packagingAndForwarding?: string
      delivery?: string
      payment?: string
    }
  }[]
  validFrom: string | Date
  validTo: string | Date
  attachmentUrl?: string
  attachmentName?: string
}

// Helper function to save file
async function saveFile(file: File): Promise<string> {
  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  // Create uploads directory if it doesn't exist
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'arcs')
  if (!fs.existsSync(uploadDir)) {
    await mkdir(uploadDir, { recursive: true })
  }

  // Generate a unique filename with timestamp and random string
  const timestamp = Date.now()
  const randomString = Math.random().toString(36).substring(2, 10)
  const fileExtension = path.extname(file.name)
  const uniqueFilename = `${timestamp}-${randomString}${fileExtension}`
  const filePath = path.join(uploadDir, uniqueFilename)
  
  await writeFile(filePath, buffer)
  return `/uploads/arcs/${uniqueFilename}`
}

// Ensure upload directory exists
async function ensureUploadDir() {
  try {
    await mkdir(join(process.cwd(), 'public', 'uploads', 'arcs'), { recursive: true })
  } catch (error) {
    console.error('Error creating upload directory:', error)
  }
}

// Transform item fields for database storage
function transformItemForStorage(item: ItemType) {
  return {
    materialName: item.name,
    brandName: item.brand || item.make || '',
    uom: item.unit || '',
    quantity: item.quantity || 1,
    unitPrice: item.rate || 0,
    discountPercentage: item.discount || 0
  }
}

// Transform item groups for database storage
function transformItemGroupsForStorage(itemGroups: ItemGroup[]) {
  return itemGroups.map(group => ({
    materialGroup: group.name,
    suppliers: group.suppliers.map(supplier => ({
      supplierName: supplier.vendorName,
      items: supplier.items.map(transformItemForStorage)
    }))
  }))
}

export async function GET(request: Request) {
  try {
    await dbConnect()
    const arcs = await Arc.find()

    // Fetch supplier details for each ARC
    const arcsWithSupplierDetails = await Promise.all(
      arcs.map(async (arc) => {
        const supplierDetails = await Promise.all(
          arc.suppliers.map(async (supplier: any) => {
            let supplierDoc;
            try {
              supplierDoc = await SupplierModel.findOne({ vendorName: supplier.supplierName });
            } catch (error) {
              console.error('Error fetching supplier document:', error);
              supplierDoc = null;
            }

            const supplierData = supplier.toObject()

            return {
              ...supplierData,
              contactPerson: supplierDoc ? supplierDoc?.contactPersons?.[0]?.name || null : null,
              phone: supplierDoc ? supplierDoc?.contactPersons?.[0]?.phone || null : null,
              city: supplierDoc ? supplierDoc?.city || null : null,
              terms: {
                gst: supplier.terms?.gst || '',
                incoterms: supplier.terms?.incoterms || '',
                packagingAndForwarding: supplier.terms?.packagingAndForwarding || '',
                delivery: supplier.terms?.delivery || '',
                payment: supplier.terms?.payment || ''
              },
              items: supplier.items.map((item: any) => ({
                ...item,
                supplierName: supplier.supplierName
              }))
            }
          })
        )

        const arcData = arc.toObject()
        const itemGroups = [{
          _id: arcData._id,
          tempId: arcData._id,
          name: arcData.materialGroup,
          suppliers: arcData.suppliers.map((supplier: any) => ({
            _id: supplier._id,
            tempId: supplier._id,
            name: supplier.supplierName,
            vendorName: supplier.supplierName,
            items: supplier.items.map((item: any) => ({
              _id: item._id,
              tempId: item._id,
              name: item.materialName,
              make: item.brandName,
              brand: item.brandName,
              unit: item.uom,
              rate: item.unitPrice,
              discount: item.discountPercentage,
              quantity: item.quantity,
              description: ''
            }))
          }))
        }]

        return {
          ...arcData,
          itemGroups,
          arcDate: arcData.validFrom,
          season: arcData.season || '',
          documents: arcData.attachmentUrl ? [arcData.attachmentUrl] : [],
          suppliers: supplierDetails
        }
      })
    )

    return new NextResponse(JSON.stringify(arcsWithSupplierDetails), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  } catch (error) {
    console.error('Error in GET /api/arcs:', error)
    return new NextResponse(JSON.stringify({ error: 'Internal Server Error' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect()
    const data: ArcRequestData = await request.json()

    // Validate required fields
    if (!data.materialGroup) {
      return NextResponse.json(
        { error: 'Material group is required' },
        { status: 400 }
      )
    }

    if (!data.suppliers || !data.suppliers.length) {
      return NextResponse.json(
        { error: 'At least one supplier is required' },
        { status: 400 }
      )
    }

    // Validate suppliers and items
    for (const supplier of data.suppliers) {
      if (!supplier.supplierName) {
        return NextResponse.json(
          { error: 'Supplier name is required' },
          { status: 400 }
        )
      }

      if (!supplier.items || !supplier.items.length) {
        return NextResponse.json(
          { error: 'Each supplier must have at least one item' },
          { status: 400 }
        )
      }

      for (const item of supplier.items) {
        if (!item.materialName || !item.uom) {
          return NextResponse.json(
            { error: 'Material name and UOM are required for all items' },
            { status: 400 }
          )
        }
      }
    }

    // Find and link supplier references
    const supplierPromises = data.suppliers.map(async (supplier) => {
      // Find the supplier document by vendorName
      const supplierDoc = await SupplierModel.findOne({ 
        vendorName: supplier.supplierName 
      }).lean();

      if (!supplierDoc) {
        console.warn(`Supplier not found for vendorName: ${supplier.supplierName}`);
        return {
          supplier: null, // No reference
          supplierName: supplier.supplierName,
          items: supplier.items,
          city: null,
          phone: null,
          terms: supplier.terms || {
            gst: '',
            incoterms: '',
            packagingAndForwarding: '',
            delivery: '',
            payment: ''
          }
        };
      }

      // Return supplier data with reference and contact details
      return {
        supplier: supplierDoc._id, // Store the reference
        supplierName: supplier.supplierName,
        items: supplier.items,
        city: supplierDoc.city || null,
        phone: supplierDoc.contactPersons?.[0]?.phone || null,
        terms: supplier.terms || {
          gst: '',
          incoterms: '',
          packagingAndForwarding: '',
          delivery: '',
          payment: ''
        }
      };
    });

    // Wait for all supplier lookups to complete
    const resolvedSuppliers = await Promise.all(supplierPromises);

    // Create the ARC with linked suppliers
    const arcData = {
      materialGroup: data.materialGroup,
      suppliers: resolvedSuppliers,
      validFrom: new Date(data.validFrom),
      validTo: new Date(data.validTo),
      status: 'active',
      attachmentUrl: data.attachmentUrl,
      attachmentName: data.attachmentName
    };

    console.log('Creating ARC with data:', {
      materialGroup: arcData.materialGroup,
      supplierCount: arcData.suppliers.length,
      suppliers: arcData.suppliers.map(s => ({
        name: s.supplierName,
        hasRef: !!s.supplier,
        city: s.city,
        phone: s.phone,
        itemCount: s.items.length
      }))
    });

    const arc = await Arc.create(arcData)
    return NextResponse.json(arc)
  } catch (error) {
    console.error('Error in POST /api/arcs:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create ARC' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    await dbConnect()
    const formData = await request.formData()
    const id = formData.get('id') as string
    const arcDate = formData.get('arcDate') as string
    const season = formData.get('season') as string
    const itemGroupsJson = formData.get('itemGroups') as string
    let itemGroups: ItemGroup[]

    try {
      itemGroups = JSON.parse(itemGroupsJson)
    } catch (e) {
      return NextResponse.json(
        { message: 'Invalid itemGroups data' },
        { status: 400 }
      )
    }

    if (!id || !arcDate || !season || !itemGroups) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Handle document updates
    const documents = []
    const files = formData.getAll('documents')
    const existingDocumentsJson = formData.get('existingDocuments') as string
    const existingDocuments = existingDocumentsJson ? JSON.parse(existingDocumentsJson) : []
    
    // Keep existing documents that weren't removed
    documents.push(...existingDocuments)

    // Add new documents
    for (const file of files) {
      if (file instanceof File) {
        const fileName = file.name
        const fileType = file.type
        const buffer = Buffer.from(await file.arrayBuffer())
        
        const uniqueFileName = `${new Date().getTime()}-${fileName}`
        const filePath = join(join(process.cwd(), 'public', 'uploads', 'arcs'), uniqueFileName)
        
        await ensureUploadDir()
        await writeFile(filePath, buffer)
        
        documents.push({
          fileName,
          fileType,
          fileUrl: `/uploads/arcs/${uniqueFileName}`
        })
      }
    }

    // Transform item groups before saving
    const transformedData: ArcData = {
      materialGroup: itemGroups[0]?.name || '',
      suppliers: transformItemGroupsForStorage(itemGroups)[0]?.suppliers || [],
      validFrom: new Date(arcDate),
      validTo: new Date(arcDate),
      status: 'active',
      attachmentUrl: documents[0]?.fileUrl,
      attachmentName: documents[0]?.fileName
    }

    // Update ARC document
    const updatedArc = await Arc.findByIdAndUpdate(
      id,
      { $set: transformedData },
      { new: true }
    )

    if (!updatedArc) {
      return NextResponse.json(
        { message: 'ARC not found' },
        { status: 404 }
      )
    }

    // Transform _id to id for client-side compatibility
    const transformedArc = {
      ...updatedArc.toObject(),
      id: updatedArc._id.toString(),
      _id: undefined
    }

    return NextResponse.json({
      message: 'ARC updated successfully',
      arc: transformedArc
    })

  } catch (error) {
    console.error('Error in PUT /api/arcs:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      mongooseState: mongoose.connection.readyState
    })

    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Error updating ARC' },
      { status: 500 }
    )
  }
}
