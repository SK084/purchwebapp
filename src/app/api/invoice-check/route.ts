import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { ProformaInvoice } from '@/models/ProformaInvoice'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import mongoose from 'mongoose'

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Please log in to continue' },
        { status: 401 }
      )
    }

    // Connect to database
    await dbConnect()

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const invoiceNo = searchParams.get('invoiceNo')
    const vendorId = searchParams.get('vendorId')
    const date = searchParams.get('date')

    // Validate required parameters
    if (!invoiceNo || !vendorId) {
      return NextResponse.json(
        { error: 'Missing parameters', message: 'Invoice number and vendor ID are required' },
        { status: 400 }
      )
    }

    // Check if invoice number exists
    const existingInvoice = await ProformaInvoice.findOne({
      $or: [
        { invoiceNumber: invoiceNo },
        { invoiceNumber: invoiceNo.trim() }
      ]
    })

    // If no existing invoice with this number, it's unique
    if (!existingInvoice) {
      return NextResponse.json({ 
        unique: true, 
        message: 'Invoice number is available' 
      })
    }

    // Get the vendor ID for the existing invoice
    const existingPO = await PurchaseOrder.findById(existingInvoice.purchaseOrder).select('vendor')
    
    if (!existingPO || !existingPO.vendor) {
      // Can't determine vendor, so we'll treat it as unique to be safe
      return NextResponse.json({ 
        unique: true, 
        message: 'Invoice number is available' 
      })
    }

    // Check if it's the same vendor
    const isSameVendor = existingPO.vendor.toString() === vendorId.toString();
    
    console.log('Vendor comparison:', {
      existingVendor: existingPO.vendor.toString(),
      requestVendor: vendorId.toString(),
      isSameVendor
    });

    // If it's not the same vendor, the invoice number is available
    if (!isSameVendor) {
      return NextResponse.json({ 
        unique: true, 
        message: 'Invoice number is available for this vendor' 
      })
    }

    // Check if the date was provided and matches
    if (date) {
      const existingDate = existingInvoice.invoiceDate ? new Date(existingInvoice.invoiceDate) : null
      const newDate = new Date(date)

      // Compare dates (ignoring time)
      const isSameDate = existingDate && 
        existingDate.getFullYear() === newDate.getFullYear() &&
        existingDate.getMonth() === newDate.getMonth() &&
        existingDate.getDate() === newDate.getDate()

      // If it's the same vendor and date, it's a duplicate
      if (isSameDate) {
        return NextResponse.json(
          { 
            error: 'Duplicate invoice number for vendor and date', 
            message: 'This invoice number already exists for this vendor on the same date' 
          },
          { status: 400 }
        )
      }

      // Same vendor but different date - still a duplicate per requirements
      return NextResponse.json(
        { 
          error: 'Duplicate invoice number for vendor', 
          message: 'This invoice number already exists for this vendor' 
        },
        { status: 400 }
      )
    }

    // If we get here, it's a duplicate for the same vendor
    return NextResponse.json(
      { 
        error: 'Duplicate invoice number for vendor', 
        message: 'This invoice number already exists for this vendor' 
      },
      { status: 400 }
    )
  } catch (error: any) {
    console.error('Error checking invoice number:', error)
    return NextResponse.json(
      { 
        error: 'Server error',
        message: error.message || 'An unexpected error occurred'
      },
      { status: 500 }
    )
  }
} 