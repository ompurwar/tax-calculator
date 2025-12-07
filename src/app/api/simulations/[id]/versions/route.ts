import { connectDB } from '@/lib/mongoose';
import { SimulationVersion } from '@/lib/models/simulation';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Get versions for a simulation
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    const versions = await SimulationVersion.find({ simulationId: params.id })
      .sort({ createdAt: -1 })
      .limit(20);
    
    return NextResponse.json(versions);
  } catch (error) {
    console.error('Error fetching versions:', error);
    return NextResponse.json({ error: 'Failed to fetch versions' }, { status: 500 });
  }
}

// Create a new version
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    const { userId, versionName, data } = await request.json();
    
    if (!userId || !versionName) {
      return NextResponse.json(
        { error: 'userId and versionName are required' },
        { status: 400 }
      );
    }
    
    const version = new SimulationVersion({
      simulationId: params.id,
      userId,
      versionName,
      data
    });
    
    await version.save();
    
    return NextResponse.json(version, { status: 201 });
  } catch (error) {
    console.error('Error creating version:', error);
    return NextResponse.json({ error: 'Failed to create version' }, { status: 500 });
  }
}
