import { NextResponse } from "next/server";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/dbConnect';
import { Transporter } from '@/models/Transporter';
import mongoose from 'mongoose';

// GET all transporters
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const transporters = await Transporter.find()
      .sort({ name: 1 })
      .lean();

    return NextResponse.json(transporters);
  } catch (error: any) {
    console.error('Error in GET /api/transporters:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST new transporter
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const data = await request.json();
    
    // Check if transporter already exists
    const existingTransporter = await Transporter.findOne({ 
      name: { $regex: new RegExp(`^${data.name.trim()}$`, 'i') }
    });

    if (existingTransporter) {
      return NextResponse.json(
        { error: 'Transporter with this name already exists' },
        { status: 400 }
      );
    }

    const transporter = await Transporter.create({
      name: data.name.trim()
    });

    return NextResponse.json(transporter, { status: 201 });
  } catch (error: any) {
    console.error('Error in POST /api/transporters:', error);
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Transporter with this name already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT update transporter
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const data = await request.json();
    const { id, name } = data;

    if (!id || !name) {
      return NextResponse.json(
        { error: 'Transporter ID and name are required' },
        { status: 400 }
      );
    }

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: 'Invalid transporter ID format' },
        { status: 400 }
      );
    }

    // Check if new name already exists for a different transporter
    const existingTransporter = await Transporter.findOne({
      _id: { $ne: id },
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') }
    });
    
    if (existingTransporter) {
      return NextResponse.json(
        { error: 'Transporter with this name already exists' },
        { status: 400 }
      );
    }

    const updatedTransporter = await Transporter.findByIdAndUpdate(
      id,
      { name: name.trim() },
      { new: true, runValidators: true }
    );

    if (!updatedTransporter) {
      return NextResponse.json(
        { error: 'Transporter not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedTransporter);
  } catch (error: any) {
    console.error('Error in PUT /api/transporters:', error);
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Transporter with this name already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE transporter
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Transporter ID is required' },
        { status: 400 }
      );
    }

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: 'Invalid transporter ID format' },
        { status: 400 }
      );
    }

    const deletedTransporter = await Transporter.findByIdAndDelete(id);

    if (!deletedTransporter) {
      return NextResponse.json(
        { error: 'Transporter not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: 'Transporter deleted successfully' });
  } catch (error: any) {
    console.error('Error in DELETE /api/transporters:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 