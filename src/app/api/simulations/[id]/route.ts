import { connectDB } from '@/lib/mongoose';
import { Simulation } from '@/lib/models/simulation';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Get a specific simulation
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    const simulation = await Simulation.findById(params.id);
    
    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }
    
    return NextResponse.json(simulation);
  } catch (error) {
    console.error('Error fetching simulation:', error);
    return NextResponse.json({ error: 'Failed to fetch simulation' }, { status: 500 });
  }
}

// Update a simulation
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    const data = await request.json();
    
    const simulation = await Simulation.findByIdAndUpdate(
      params.id,
      {
        ...data,
        lastUpdated: new Date()
      },
      { new: true, runValidators: true }
    );
    
    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }
    
    return NextResponse.json(simulation);
  } catch (error) {
    console.error('Error updating simulation:', error);
    return NextResponse.json({ error: 'Failed to update simulation' }, { status: 500 });
  }
}

// Delete a simulation
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    const simulation = await Simulation.findByIdAndDelete(params.id);
    
    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }
    
    return NextResponse.json({ message: 'Simulation deleted' });
  } catch (error) {
    console.error('Error deleting simulation:', error);
    return NextResponse.json({ error: 'Failed to delete simulation' }, { status: 500 });
  }
}
