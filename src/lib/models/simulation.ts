import mongoose, { Schema, Document } from 'mongoose';

export interface IInvestment {
  id: string;
  name: string;
  type: string;
  value: number;
  annualRoi: number;
  riskLevel: string;
}

export interface IIncome {
  id: string;
  name: string;
  annualAmount: number;
  growthRate: number;
  startYear: number;
  endYear: number;
}

export interface IExpense {
  id: string;
  name: string;
  monthlyAmount: number;
  growthRate: number;
  startYear: number;
  endYear: number;
}

export interface ILoan {
  id: string;
  name: string;
  principal: number;
  rate: number;
  tenure: number;
  emi: number;
  startYear: number;
}

export interface IMilestone {
  id: string;
  name: string;
  targetYear: number;
  targetAmount: number;
  category: string;
}

export interface ISimulation extends Document {
  userId: string;
  displayName: string;
  currentBalance: number;
  simulationYears: number;
  investments: IInvestment[];
  incomes: IIncome[];
  expenses: IExpense[];
  loans: ILoan[];
  milestones: IMilestone[];
  lastUpdated: Date;
  createdAt: Date;
}

export interface ISimulationVersion extends Document {
  simulationId: mongoose.Types.ObjectId;
  userId: string;
  versionName: string;
  data: {
    currentBalance: number;
    simulationYears: number;
    investments: IInvestment[];
    incomes: IIncome[];
    expenses: IExpense[];
    loans: ILoan[];
    milestones: IMilestone[];
  };
  createdAt: Date;
}

const investmentSchema = new Schema({
  id: String,
  name: String,
  type: String,
  value: Number,
  annualRoi: Number,
  riskLevel: String
}, { _id: false });

const incomeSchema = new Schema({
  id: String,
  name: String,
  annualAmount: Number,
  growthRate: Number,
  startYear: Number,
  endYear: Number
}, { _id: false });

const expenseSchema = new Schema({
  id: String,
  name: String,
  monthlyAmount: Number,
  growthRate: Number,
  startYear: Number,
  endYear: Number
}, { _id: false });

const loanSchema = new Schema({
  id: String,
  name: String,
  principal: Number,
  rate: Number,
  tenure: Number,
  emi: Number,
  startYear: Number
}, { _id: false });

const milestoneSchema = new Schema({
  id: String,
  name: String,
  targetYear: Number,
  targetAmount: Number,
  category: String
}, { _id: false });

const simulationSchema = new Schema<ISimulation>({
  userId: { type: String, required: true, index: true },
  displayName: { type: String, default: 'My Simulation' },
  currentBalance: { type: Number, default: 0 },
  simulationYears: { type: Number, default: 20 },
  investments: [investmentSchema],
  incomes: [incomeSchema],
  expenses: [expenseSchema],
  loans: [loanSchema],
  milestones: [milestoneSchema],
  lastUpdated: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

const simulationVersionSchema = new Schema<ISimulationVersion>({
  simulationId: { type: Schema.Types.ObjectId, ref: 'Simulation', required: true },
  userId: { type: String, required: true, index: true },
  versionName: { type: String, required: true },
  data: {
    currentBalance: Number,
    simulationYears: Number,
    investments: [investmentSchema],
    incomes: [incomeSchema],
    expenses: [expenseSchema],
    loans: [loanSchema],
    milestones: [milestoneSchema]
  },
  createdAt: { type: Date, default: Date.now, index: true }
});

// Create indexes for better query performance
simulationSchema.index({ userId: 1, createdAt: -1 });
simulationVersionSchema.index({ simulationId: 1, createdAt: -1 });
simulationVersionSchema.index({ userId: 1, createdAt: -1 });

export const Simulation = mongoose.models.Simulation || mongoose.model<ISimulation>('Simulation', simulationSchema);
export const SimulationVersion = mongoose.models.SimulationVersion || mongoose.model<ISimulationVersion>('SimulationVersion', simulationVersionSchema);
