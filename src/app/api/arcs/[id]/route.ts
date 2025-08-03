import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import Arc from '@/models/Arc'
import { writeFile, mkdir, unlink } from 'fs/promises'
import path from 'path'
import fs from 'fs'
import mongoose from 'mongoose'
import { join } from 'path'
import Supplier from '@/models/Supplier'
import dbConnect from '@/lib/dbConnect'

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

// Helper function to delete file
async function deleteFile(fileUrl: string): Promise<void> {
  if (!fileUrl) return
  
  try {
    const filePath = path.join(process.cwd(), 'public', fileUrl)
    if (fs.existsSync(filePath)) {
      await unlink(filePath)
    }
  } catch (error) {
    console.error('Error deleting file:', error)
    // Don't throw error as file deletion is secondary to ARC deletion
  }
}

// Ensure upload directory exists
async function ensureUploadDir() {
  try {
    await mkdir(join(process.cwd(), 'public', 'uploads', 'arcs'), { recursive: true })
  } catch (error) {
    console.error('Error creating upload directory:', error)
  }
}

interface RouteParams {
  params: {
    id: string
  }
}

interface SupplierItem {
  materialName: string;
  brandName: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
}

interface SupplierTerms {
  gst: string;
  incoterms: string;
  packagingAndForwarding: string;
  delivery: string;
  payment: string;
}

interface ContactPerson {
  phone: string;
}

interface SupplierReference {
  _id: mongoose.Types.ObjectId;
  name: string;
  vendorName: string;
  city: string;
  contactPersons: ContactPerson[];
}

interface Supplier {
  _id?: mongoose.Types.ObjectId;
  supplierName: string;
  vendorName?: string;
  city?: string;
  phone?: string;
  items: SupplierItem[];
  terms?: SupplierTerms;
  supplier?: SupplierReference;
  contactPerson?: ContactPerson;
}

interface TransformedSupplier {
  supplierName: string;
  city: string | null;
  phone: string | null;
  items: SupplierItem[];
  terms?: SupplierTerms;
}

interface ResolvedSupplier extends TransformedSupplier {
  supplier: mongoose.Types.ObjectId | null;
}

interface ArcDocument {
  _id: mongoose.Types.ObjectId;
  materialGroup: string;
  suppliers: Supplier[];
  validFrom?: Date;
  validTo?: Date;
  attachmentUrl?: string;
  updatedAt: Date;
}

interface SupplierDetails {
  name?: string;
  vendorName?: string;
  city?: string;
  contactPersons?: ContactPerson[];
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Connect to database
    await dbConnect();

    // First, check if the ID is valid
    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid ARC ID format' },
        { status: 400 }
      );
    }

    // First find the ARC without population to check raw data
    const rawArc = await Arc.findById(params.id).lean().exec();
    if (!rawArc) {
      return NextResponse.json(
        { error: 'ARC not found' },
        { status: 404 }
      );
    }

    console.log('Raw ARC data before population:', {
      found: !!rawArc,
      hasSuppliers: rawArc?.suppliers?.length > 0,
      supplierCount: rawArc?.suppliers?.length || 0,
      suppliers: rawArc?.suppliers?.map((s: Supplier) => ({
        _id: s._id?.toString(),
        supplierName: s.supplierName,
        city: s.city,
        phone: s.phone,
        hasSupplierRef: !!s.supplier,
        supplierRefId: s.supplier?.toString()
      }))
    });

    // Now get the populated version
    const arc = await Arc.findById(params.id)
      .populate({
        path: 'suppliers.supplier',
        model: Supplier,
        select: 'name vendorName city contactPersons'
      })
      .lean({ virtuals: true })
      .exec() as ArcDocument;

    if (!arc) {
      return NextResponse.json(
        { error: 'ARC not found' },
        { status: 404 }
      );
    }

    // Add detailed logging for supplier population
    console.log('Raw ARC data after population:', {
      found: !!arc,
      hasSuppliers: arc?.suppliers?.length > 0,
      supplierCount: arc?.suppliers?.length || 0,
      suppliers: arc?.suppliers?.map((s: Supplier) => ({
        supplierName: s.supplierName,
        hasSupplierRef: !!s.supplier,
        supplierRefData: s.supplier ? {
          name: s.supplier.name,
          vendorName: s.supplier.vendorName,
          city: s.supplier.city,
          hasContactPersons: !!s.supplier.contactPersons?.length,
          firstContactPhone: s.supplier.contactPersons?.[0]?.phone
        } : null,
        directCity: s.city,
        directPhone: s.phone,
        rawSupplier: s
      }))
    });

    // Transform supplier data
    const transformedSuppliers = (arc.suppliers || []).map((supplier: Supplier) => {
      try {
        const supplierDetails: SupplierDetails = supplier.supplier || {};
        
        // Get phone from multiple possible sources with detailed logging
        let mainPhone = null;
        const phoneSources = {
          contactPersons: supplierDetails.contactPersons?.[0]?.phone,
          directPhone: supplier.phone,
          contactPersonPhone: supplier.contactPerson?.phone
        };
        
        console.log('Phone sources for supplier:', {
          supplierName: supplier.supplierName,
          sources: phoneSources,
          hasContactPersons: !!supplierDetails.contactPersons?.length,
          hasDirectPhone: !!supplier.phone,
          hasContactPerson: !!supplier.contactPerson
        });
        
        // Try to get phone from all possible sources
        mainPhone = supplier.phone || // Direct phone on supplier
                   supplierDetails.contactPersons?.[0]?.phone || // Contact person's phone from supplier reference
                   supplier.contactPerson?.phone || // Contact person's phone directly on supplier
                   null;
        
        // Get name from multiple possible sources with detailed logging
        const nameOptions = {
          supplierName: supplierDetails.name,
          vendorName: supplierDetails.vendorName,
          directSupplierName: supplier.supplierName,
          directVendorName: supplier.vendorName
        };
        
        console.log('Name options for supplier:', {
          options: nameOptions,
          hasSupplierRef: !!supplierDetails,
          finalName: nameOptions.supplierName || 
                    nameOptions.vendorName || 
                    nameOptions.directSupplierName || 
                    nameOptions.directVendorName || 
                    'Unknown Supplier'
        });
        
        // Get city from multiple possible sources with detailed logging
        const cityOptions = {
          supplierCity: supplierDetails.city,
          directCity: supplier.city
        };
        
        console.log('City options for supplier:', {
          options: cityOptions,
          hasSupplierRef: !!supplierDetails,
          finalCity: cityOptions.supplierCity || cityOptions.directCity || null
        });
        
        // Try to get city from all possible sources
        const city = supplier.city || // Direct city on supplier
                    supplierDetails.city || // City from supplier reference
                    null;

        const transformed: TransformedSupplier = {
          supplierName: supplier.supplierName || // Direct supplier name
                       supplierDetails.name || // Name from supplier reference
                       supplierDetails.vendorName || // Vendor name from supplier reference
                       'Unknown Supplier',
          city: city,
          phone: mainPhone,
          items: supplier.items.map((item: SupplierItem) => ({
            materialName: item.materialName || '',
            brandName: item.brandName || '',
            uom: item.uom || '',
            quantity: item.quantity || 0,
            unitPrice: item.unitPrice || 0,
            discountPercentage: item.discountPercentage || 0
          })),
          terms: supplier.terms
        };

        console.log('Final transformed supplier:', {
          name: transformed.supplierName,
          city: transformed.city,
          phone: transformed.phone,
          hasCity: !!transformed.city,
          hasPhone: !!transformed.phone,
          itemCount: transformed.items?.length
        });

        return transformed;
      } catch (supplierError) {
        console.error('Error processing supplier:', supplierError);
        console.log('Problematic supplier data:', JSON.stringify(supplier, null, 2));
        // Return a safe default if transformation fails
        return {
          supplierName: supplier.supplierName || supplier.vendorName || 'Unknown Supplier',
          city: supplier.city || null,
          phone: supplier.phone || null,
          items: supplier.items || [],
          terms: supplier.terms
        };
      }
    });

    console.log('All transformed suppliers:', transformedSuppliers.map((s: TransformedSupplier) => ({
      name: s.supplierName,
      city: s.city,
      phone: s.phone,
      hasCity: !!s.city,
      hasPhone: !!s.phone,
      itemCount: s.items?.length
    })));

    const transformedArc = {
      ...arc,
      suppliers: transformedSuppliers
    };

    return NextResponse.json(transformedArc);
  } catch (error) {
    console.error('Error in GET /api/arcs/[id]:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    await dbConnect();
    const data = await request.json();

    // Validate required fields
    if (!data.materialGroup) {
      return NextResponse.json(
        { error: 'Material group is required' },
        { status: 400 }
      );
    }

    if (!data.suppliers || !Array.isArray(data.suppliers) || data.suppliers.length === 0) {
      return NextResponse.json(
        { error: 'At least one supplier is required' },
        { status: 400 }
      );
    }

    // Find and link supplier references
    const supplierPromises = data.suppliers.map(async (supplier: Supplier) => {
      if (!supplier.supplierName) {
        return {
          supplier: null,
          supplierName: 'Unknown Supplier',
          items: [],
          city: null,
          phone: null,
          terms: {
            gst: '',
            incoterms: '',
            packagingAndForwarding: '',
            delivery: '',
            payment: ''
          }
        };
      }

      // Find the supplier document by vendorName
      const supplierDoc = await Supplier.findOne({ 
        vendorName: supplier.supplierName 
      }).lean();

      if (!supplierDoc) {
        console.warn(`Supplier not found for vendorName: ${supplier.supplierName}`);
        return {
          supplier: null, // No reference
          supplierName: supplier.supplierName,
          items: supplier.items || [],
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
        items: (supplier.items || []).map(item => ({
          materialName: item.materialName || '',
          brandName: item.brandName || '',  // Ensure brandName has a default value
          uom: item.uom || '',
          quantity: item.quantity || 0,
          unitPrice: item.unitPrice || 0,
          discountPercentage: item.discountPercentage || 0
        })),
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

    // Format dates if they exist
    const updateData = {
      ...data,
      suppliers: resolvedSuppliers,
      validFrom: data.validFrom ? new Date(data.validFrom) : undefined,
      validTo: data.validTo ? new Date(data.validTo) : undefined,
      updatedAt: new Date()
    };

    console.log('Updating ARC with data:', {
      arcId: params.id,
      materialGroup: updateData.materialGroup,
      supplierCount: updateData.suppliers.length,
      suppliers: updateData.suppliers.map((s: ResolvedSupplier) => ({
        name: s.supplierName,
        hasRef: !!s.supplier,
        city: s.city,
        phone: s.phone,
        itemCount: s.items?.length || 0
      }))
    });

    const arc = await Arc.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    ).lean().exec() as ArcDocument;

    if (!arc) {
      return NextResponse.json(
        { error: 'ARC not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(arc);
  } catch (error) {
    console.error('Error in PUT /api/arcs/[id]:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update ARC' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    await dbConnect();

    const arc = await Arc.findById(params.id).lean().exec() as ArcDocument;
    if (!arc) {
      return NextResponse.json(
        { error: 'ARC not found' },
        { status: 404 }
      );
    }

    // Delete associated file if exists
    if (arc.attachmentUrl) {
      await deleteFile(arc.attachmentUrl);
    }

    await Arc.findByIdAndDelete(params.id);

    return NextResponse.json({ message: 'ARC deleted successfully' });
  } catch (error) {
    console.error('Error in DELETE /api/arcs/[id]:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete ARC' },
      { status: 500 }
    );
  }
} 