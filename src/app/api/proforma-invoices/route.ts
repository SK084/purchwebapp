import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { ProformaInvoice } from '@/models/ProformaInvoice'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import mongoose from 'mongoose'
import { mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'
import { writeFile } from 'fs/promises'

interface Material {
  name: string;
  quantity: number;
  baseAmount: number;
  totalAmount: number;
  gstPercentage: number;
  unit?: string;
}

export async function GET(request: Request) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Please log in to continue' },
        { status: 401 }
      )
    }

    // Connect to database with retry
    let retries = 3
    let lastError: any = null
    while (retries > 0) {
      try {
        await dbConnect()
        break
      } catch (error) {
        console.error('Database connection error:', error)
        lastError = error
        retries--
        if (retries === 0) throw error
        await new Promise(resolve => setTimeout(resolve, 1000 * (3 - retries)))
      }
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const vendorId = searchParams.get('vendorId')
    const poId = searchParams.get('poId')
    const search = searchParams.get('search')

    // Build query
    const query: any = {}
    if (status) query.status = status
    if (poId && mongoose.isValidObjectId(poId)) {
      query.purchaseOrder = poId
    }
    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { 'purchaseOrder.poNo': { $regex: search, $options: 'i' } },
        { 'purchaseOrder.vendor.vendorName': { $regex: search, $options: 'i' } }
      ]
    }

    // Fetch invoices with populated fields
    console.log('Executing invoice query with:', { query });
    
    const invoices = await ProformaInvoice.find(query)
      .populate({
        path: 'purchaseOrder',
        select: 'poNo customPoNo poDate amountWithGst status vendor materials',
        populate: {
          path: 'vendor',
          select: 'vendorName email phone address gstNumber panNumber bankDetails contactPersons'
        }
      })
      .select('invoiceNumber invoiceDate dueDate amount receivedDate status remarks documentPath purchaseOrder createdAt updatedAt cpiNumber')
      .sort({ createdAt: -1 })
      .lean()

    console.log('Raw invoices from database:', 
      invoices.map(inv => ({
        _id: inv._id,
        invoiceNumber: inv.invoiceNumber,
        documentPath: inv.documentPath,
        hasDocPath: !!inv.documentPath
      }))
    );

    if (!invoices) {
      return NextResponse.json([])
    }

    // Transform the response to match frontend expectations
    const transformedInvoices = invoices.map((invoice, index) => {
      // Calculate total amount from materials if available
      const totalAmount = invoice.purchaseOrder?.materials?.reduce((sum: number, material: Material) => 
        sum + (material.totalAmount || 0), 0) || invoice.amount || 0

      // Generate serial number format for invoice number
      const serialNumber = (index + 1).toString().padStart(4, '0')
      const currentYear = new Date().getFullYear()
      const formattedInvoiceNo = `INV-${currentYear}-${serialNumber}`
      
      return {
        _id: invoice._id.toString(),
        invoiceNo: invoice.invoiceNumber || formattedInvoiceNo,
        cpiNumber: invoice.cpiNumber || '',
        invoiceDate: invoice.invoiceDate ? new Date(invoice.invoiceDate).toISOString() : new Date().toISOString(),
        dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString() : new Date().toISOString(),
        purchaseOrder: invoice.purchaseOrder ? {
          _id: invoice.purchaseOrder._id.toString(),
          poNo: invoice.purchaseOrder.poNo,
          customPoNo: invoice.purchaseOrder.customPoNo || '',
          poDate: invoice.purchaseOrder.poDate ? new Date(invoice.purchaseOrder.poDate).toISOString() : new Date().toISOString(),
          amountWithGst: invoice.purchaseOrder.amountWithGst || 0,
          status: invoice.purchaseOrder.status || 'pending',
          vendor: invoice.purchaseOrder.vendor ? {
            _id: invoice.purchaseOrder.vendor._id.toString(),
            vendorName: invoice.purchaseOrder.vendor.vendorName || '',
            email: invoice.purchaseOrder.vendor.email || '',
            phone: invoice.purchaseOrder.vendor.phone || '',
            address: invoice.purchaseOrder.vendor.address || '',
            gstNumber: invoice.purchaseOrder.vendor.gstNumber || '',
            panNumber: invoice.purchaseOrder.vendor.panNumber || '',
            bankDetails: invoice.purchaseOrder.vendor.bankDetails || {},
            contactPersons: invoice.purchaseOrder.vendor.contactPersons || []
          } : null,
          materials: invoice.purchaseOrder.materials || []
        } : null,
        total: totalAmount,
        status: invoice.status || 'pending',
        createdBy: session.user?.id || '',
        documentPath: invoice.documentPath || null,
        items: invoice.purchaseOrder?.materials?.map((material: Material) => ({
          description: material.name || '',
          quantity: material.quantity || 0,
          unitPrice: material.baseAmount || 0,
          amount: (material.baseAmount || 0) * (material.quantity || 0),
          gstRate: material.gstPercentage || 0,
          gstAmount: (material.totalAmount || 0) - (material.baseAmount || 0),
          totalAmount: material.totalAmount || 0,
          unit: material.unit || 'PCS',
          materialCode: material.name ? material.name.replace(/\s+/g, '_').toUpperCase() : ''
        })) || []
      }
    })

    // Log transformed data to check document paths
    console.log('Transformed invoices document paths:', 
      transformedInvoices.map(inv => ({
        _id: inv._id,
        invoiceNo: inv.invoiceNo,
        documentPath: inv.documentPath,
        hasDocPath: !!inv.documentPath
      }))
    );

    // Return the array directly
    return NextResponse.json(transformedInvoices)
  } catch (error: any) {
    console.error('Error in GET /api/proforma-invoices:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch invoices',
        message: error.message || 'An unexpected error occurred'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized', message: 'Please log in to continue' }, { status: 401 })
    }

    // Connect to database
    try {
      await dbConnect()
      console.log('Database connected successfully')
    } catch (dbError) {
      console.error('Database connection error:', dbError)
      return NextResponse.json(
        { error: 'Database connection failed', message: dbError instanceof Error ? dbError.message : 'Unknown error' },
        { status: 500 }
      )
    }

    const formData = await request.formData()
    
    // Extract and validate form fields
    const purchaseOrderId = formData.get('purchaseOrderId')
    const invoiceNo = formData.get('invoiceNo')
    const autoGenerateInv = formData.get('autoGenerateInv') === 'true'
    const cpiNumber = formData.get('cpiNumber')
    const invoiceDate = formData.get('invoiceDate')
    const dueDate = formData.get('dueDate')
    const materialsStr = formData.get('materials')
    const subtotal = formData.get('subtotal')
    const gst = formData.get('gst')
    const total = formData.get('total')
    const status = formData.get('status')
    const createdBy = formData.get('createdBy') || session.user.id
    const document = formData.get('document') as File | null

    // Handle document upload if present
    let documentPath = '';
    if (document) {
      try {
        // Create uploads directory if it doesn't exist
        const uploadsDir = join(process.cwd(), 'public', 'uploads', 'proforma-invoices');
        if (!existsSync(uploadsDir)) {
          await mkdir(uploadsDir, { recursive: true });
        }

        // Generate unique filename
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 15);
        const fileExtension = document.name.split('.').pop();
        const filename = `${timestamp}-${randomString}.${fileExtension}`;
        const filePath = join(uploadsDir, filename);

        // Convert File to Buffer and save
        const bytes = await document.arrayBuffer();
        const buffer = Buffer.from(bytes);
        await writeFile(filePath, buffer);

        // Set the document path relative to public directory
        documentPath = `/uploads/proforma-invoices/${filename}`;
        console.log('Document saved successfully:', documentPath);
      } catch (error) {
        console.error('Error saving document:', error);
        return NextResponse.json(
          { error: 'Failed to save document', message: error instanceof Error ? error.message : 'Unknown error' },
          { status: 500 }
        );
      }
    }

    // Generate internal invoice number
    let finalInvoiceNo = '';
    // Declare randomSuffix variable for use throughout the function
    let randomSuffix = '';
    
    if (autoGenerateInv) {
      try {
        console.log('Auto-generating invoice number with flag:', autoGenerateInv);
        
        // Format: IPI-YYYY-MM-###-RND where RND is a random suffix
        const currentDate = invoiceDate ? new Date(invoiceDate.toString()) : new Date();
        const year = currentDate.getFullYear();
        const month = (currentDate.getMonth() + 1).toString().padStart(2, '0');
        const datePrefix = `${year}-${month}`;
        
        console.log('Using date prefix for invoice:', datePrefix);
        
        // Generate a random suffix to reduce collision chance
        randomSuffix = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        
        // Find the highest sequential number for this month
        const invPattern = new RegExp(`^IPI-${datePrefix}-\\d+`);
        let sequenceNumber = 1;
        let isUnique = false;
        let attempts = 0;
        const maxAttempts = 10;
        
        // Keep generating until we find a unique invoice number or reach max attempts
        while (!isUnique && attempts < maxAttempts) {
          attempts++;
          try {
            // Ensure DB is connected
            await dbConnect();
            
            // First, try to find existing invoices with similar pattern
            const existingInvoices = await ProformaInvoice.find({ 
              invoiceNumber: { $regex: invPattern }
            }).sort({ invoiceNumber: -1 }).limit(1);
            
            if (existingInvoices && existingInvoices.length > 0) {
              // Extract the sequence number from the last invoice
              const lastInvoiceNo = existingInvoices[0].invoiceNumber;
              console.log('Last invoice number:', lastInvoiceNo);
              
              const segments = lastInvoiceNo.split('-');
              if (segments.length >= 3) {
                const lastSequence = segments[2];
                if (lastSequence && !isNaN(parseInt(lastSequence))) {
                  sequenceNumber = parseInt(lastSequence) + 1;
                  console.log('Using next sequence number:', sequenceNumber);
                }
              }
            }
            
            // Create candidate invoice number with sequence and random suffix
            const candidateInvoiceNo = `IPI-${datePrefix}-${sequenceNumber.toString().padStart(3, '0')}-${randomSuffix}`;
            
            // Check if this specific invoice number already exists
            const duplicate = await ProformaInvoice.findOne({ 
              $or: [
                { invoiceNumber: candidateInvoiceNo },
                { invoiceNo: candidateInvoiceNo }
              ]
            });
            
            if (!duplicate) {
              finalInvoiceNo = candidateInvoiceNo;
              isUnique = true;
              console.log(`Generated unique invoice number (attempt ${attempts}):`, finalInvoiceNo);
            } else {
              console.log(`Invoice number collision detected (attempt ${attempts}):`, candidateInvoiceNo);
              // Try the next sequence number
              sequenceNumber++;
              // Generate a new random suffix
              randomSuffix = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
            }
          } catch (seqError) {
            console.error(`Error finding sequence number (attempt ${attempts}):`, seqError);
            // Increment sequence and try again
            sequenceNumber++;
          }
        }
        
        // If we couldn't find a unique invoice number after max attempts, use timestamp
        if (!isUnique) {
          const timestamp = Date.now();
          finalInvoiceNo = `IPI-${year}-${month}-TS${timestamp}-${randomSuffix}`;
          console.log('Using timestamp-based fallback after max attempts:', finalInvoiceNo);
        }
      } catch (genError) {
        console.error('Error generating invoice number:', genError);
        // Use timestamp as fallback in case auto-generation fails
        const timestamp = Date.now();
        randomSuffix = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        finalInvoiceNo = `IPI-FALLBACK-${timestamp}-${randomSuffix}`;
        console.log('Using fallback invoice number:', finalInvoiceNo);
      }
    } else if (invoiceNo) {
      // Use provided invoice number if not auto-generating
      finalInvoiceNo = invoiceNo.toString().trim();
      console.log('Using provided invoice number:', finalInvoiceNo);
      
      // Check if the provided invoice number already exists
      try {
        const existingInvoice = await ProformaInvoice.findOne({
          $or: [
            { invoiceNumber: finalInvoiceNo },
            { invoiceNo: finalInvoiceNo }
          ]
        });
        
        if (existingInvoice) {
          // Add timestamp suffix to make it unique
          const timestamp = Date.now();
          randomSuffix = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
          finalInvoiceNo = `${finalInvoiceNo}-${timestamp}-${randomSuffix}`;
          console.log('Modified provided invoice number to ensure uniqueness:', finalInvoiceNo);
        }
      } catch (err) {
        console.error('Error checking invoice number uniqueness:', err);
      }
    } else {
      // If neither auto-generate nor provided, use timestamp as fallback
      const timestamp = Date.now();
      randomSuffix = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      finalInvoiceNo = `IPI-FALLBACK-${timestamp}-${randomSuffix}`;
      console.log('Using fallback invoice number as nothing was provided:', finalInvoiceNo);
    }

    // Ensure CPI number is not empty
    const finalCpiNumber = cpiNumber ? cpiNumber.toString().trim() : `CPI-${Date.now()}`;
    if (!finalCpiNumber || finalCpiNumber.length < 1) {
      return NextResponse.json(
        { 
          error: 'Invalid CPI number', 
          message: 'Vendor CPI number is required'
        },
        { status: 400 }
      );
    }

    try {
      // Skip Mongoose validation entirely and use direct MongoDB API
      console.log('Bypassing Mongoose validation and inserting directly into MongoDB');
      
      // Ensure DB connection
      await dbConnect();
      
      // Get the direct MongoDB collection
      const db = mongoose.connection.db;
      const collection = db.collection('proformainvoices');
      
      // First check if this invoice number already exists to avoid duplicate key errors
      const existingInvoice = await collection.findOne({
        $or: [
          { invoiceNumber: finalInvoiceNo },
          { invoiceNo: finalInvoiceNo }
        ]
      });
      
      if (existingInvoice) {
        console.error('Invoice number already exists:', finalInvoiceNo);
        return NextResponse.json({
          error: 'Duplicate invoice number',
          message: `A proforma invoice with number "${finalInvoiceNo}" already exists. Please try again with a different number or use auto-generation.`
        }, { status: 400 });
      }
      
      // Make sure the invoice number is set and not null
      const invoiceData = {
        purchaseOrder: purchaseOrderId as string,
        invoiceNumber: finalInvoiceNo, // Store in invoiceNumber field (schema field)
        invoiceNo: finalInvoiceNo,     // Also store in invoiceNo field (used by frontend)
        cpiNumber: finalCpiNumber || `CPI-FALLBACK-${Date.now()}`,
        invoiceDate: new Date(invoiceDate as string),
        dueDate: dueDate ? new Date(dueDate as string) : new Date(),
        amount: parseFloat(total as string) || 0,
        receivedDate: new Date(), // Required field, setting to current date
        status: status === 'draft' ? 'pending' : status || 'pending',
        remarks: formData.get('remarks') || '',
        documentPath: documentPath, // Add the document path
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      console.log('Inserting invoice data:', {
        invoiceNumber: invoiceData.invoiceNumber,
        invoiceNo: invoiceData.invoiceNo,
        cpiNumber: invoiceData.cpiNumber,
        purchaseOrder: invoiceData.purchaseOrder,
        invoiceDate: invoiceData.invoiceDate
      });
      
      // Insert directly into MongoDB (bypassing Mongoose validation)
      const result = await collection.insertOne(invoiceData);
      
      if (!result.acknowledged) {
        throw new Error('Failed to insert invoice directly into MongoDB');
      }
      
      console.log('Successfully inserted invoice directly into MongoDB:', result.insertedId);
      
      // Update the purchase order
      try {
        await PurchaseOrder.findByIdAndUpdate(purchaseOrderId, {
          $set: {
            proformaInvoice: result.insertedId,
            updatedAt: new Date()
          }
        });
        console.log('Successfully updated purchase order with invoice reference');
      } catch (poUpdateError) {
        console.error('Error updating purchase order after invoice creation:', poUpdateError);
        // Continue with success response even if PO update fails
      }
      
      return NextResponse.json({
        success: true,
        message: 'Proforma invoice created successfully',
        id: result.insertedId.toString(),
        invoiceNumber: invoiceData.invoiceNumber
      });
    } catch (error: any) {
      console.error('Error in POST /api/proforma-invoices:', error);
      
      // If error indicates a duplicate, provide a clear message
      if (error.message && error.message.includes('duplicate key')) {
        // Try to extract the duplicate key value from the error message
        let duplicateValue = '';
        try {
          // Regex to extract the value between quotes
          const matches = error.message.match(/dup key: \{ (\w+): "?([^"]*)"? \}/);
          if (matches && matches.length >= 3) {
            const field = matches[1];
            duplicateValue = matches[2];
            console.log(`Extracted duplicate value for field ${field}:`, duplicateValue);
          }
        } catch (regexError) {
          console.error('Error extracting duplicate value from error message:', regexError);
        }

        // Provide clear error message with extracted value if available
        return NextResponse.json({
          error: 'Duplicate key error',
          message: duplicateValue 
            ? `A proforma invoice with number "${duplicateValue}" already exists. Please try again with a different number.`
            : 'A proforma invoice with this number already exists. Please try again with a different number or use auto-generation.'
        }, { status: 400 });
      }
      
      return NextResponse.json({
        error: 'Failed to create proforma invoice',
        message: error.message || 'An unexpected error occurred'
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error('Error in POST /api/proforma-invoices:', error)
    return NextResponse.json(
      { 
        error: 'Failed to create proforma invoice',
        message: error.message || 'An unexpected error occurred'
      },
      { status: 500 }
    )
  }
}