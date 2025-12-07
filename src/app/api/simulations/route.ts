import { connectDB } from '@/lib/mongoose';
import { Simulation, SimulationVersion } from '@/lib/models/simulation';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Get user's simulations
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const userId = request.nextUrl.searchParams.get('userId');
    
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }
    
    const simulations = await Simulation.find({ userId }).sort({ createdAt: -1 });
    
    return NextResponse.json(simulations);
  } catch (error) {
    console.error('Error fetching simulations:', error);
    return NextResponse.json({ error: 'Failed to fetch simulations' }, { status: 500 });
  }
}

// Create a new simulation
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const data = await request.json();
    
    const simulation = new Simulation({
      userId: data.userId,
      displayName: data.displayName || 'My Simulation',
      currentBalance: data.currentBalance || 0,
      simulationYears: data.simulationYears || 20,
      investments: data.investments || [],
      incomes: data.incomes || [],
      expenses: data.expenses || [],
      loans: data.loans || [],
      milestones: data.milestones || []
    });
    
    await simulation.save();
    
    return NextResponse.json(simulation, { status: 201 });
  } catch (error) {
    console.error('Error creating simulation:', error);
    return NextResponse.json({ error: 'Failed to create simulation' }, { status: 500 });
  }
}
