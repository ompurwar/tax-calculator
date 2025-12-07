import React, { useState } from 'react';
import { 
  Trash2, Plus, Repeat, CalendarClock, GitBranch, X, 
  LayoutDashboard, Sliders, Table, Settings 
} from 'lucide-react';

// --- Utility Functions ---

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatCompact = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount);
};

export const formatDate = (isoString: string) => {
  if (!isoString) return '';
  return new Date(isoString).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
};

export const formatDateMonth = (isoString: string) => {
  if (!isoString) return '';
  return new Date(isoString).toLocaleDateString('en-IN', {
    month: 'long', year: 'numeric'
  });
};

// Standard EMI Calculation
export const calculateEMI = (principal: number, ratePerAnnum: number, tenureMonths: number) => {
  if (!principal || !tenureMonths) return 0;
  if (ratePerAnnum === 0) return principal / tenureMonths;
  const r = ratePerAnnum / 12 / 100;
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
  return isNaN(emi) ? 0 : emi;
};

// --- UI Components ---

interface TabButtonProps {
  active: string;
  id: string;
  icon: React.ReactNode;
  label: string;
  onClick: (id: string) => void;
}

export const TabButton: React.FC<TabButtonProps> = ({ active, id, icon, label, onClick }) => (
    <button 
        onClick={() => onClick(id)}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
            active === id 
            ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200' 
            : 'text-slate-500 hover:text-slate-700 hover:bg-white/50'
        }`}
    >
        {icon}
        <span className="hidden md:inline">{label}</span>
    </button>
);

interface BentoMetricProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  sub?: string;
  alert?: boolean;
}

export const BentoMetric: React.FC<BentoMetricProps> = ({ title, value, icon, sub, alert }) => (
    <div className={`bg-white p-5 rounded-3xl border ${alert ? 'border-amber-200 bg-amber-50/50' : 'border-slate-100'} shadow-sm hover:shadow-md transition-shadow group`}>
        <div className="flex justify-between items-start mb-3">
            <div className={`p-2 rounded-xl group-hover:scale-110 transition-transform duration-300 ${alert ? 'bg-amber-100' : 'bg-slate-50'}`}>{icon}</div>
            {sub && <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${alert ? 'bg-amber-200 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>{sub}</span>}
        </div>
        <div className="text-slate-500 text-xs font-medium uppercase tracking-wide">{title}</div>
        <div className={`text-2xl font-semibold mt-1 tracking-tight truncate ${alert ? 'text-amber-900' : 'text-slate-900'}`}>{value}</div>
    </div>
);

interface InputCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onAdd?: () => void;
}

export const InputCard: React.FC<InputCardProps> = ({ title, icon, children, onAdd }) => (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <div className="flex items-center gap-2 text-slate-700 font-medium">
                {icon} {title}
            </div>
            {onAdd && <button onClick={onAdd} className="w-6 h-6 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-colors"><Plus size={14}/></button>}
        </div>
        <div className="p-4 space-y-2">
            {children}
        </div>
    </div>
);

interface StreamInputProps {
  data: any;
  onChange: (field: string, value: any) => void;
  onDelete: () => void;
  type: 'income' | 'expense';
  onAddVar: () => void;
  onUpdateVar: (id: number, field: string, value: any) => void;
  onDeleteVar: (id: number) => void;
}

export const StreamInput: React.FC<StreamInputProps> = ({ data, onChange, onDelete, type, onAddVar, onUpdateVar, onDeleteVar }) => {
    const isIncome = type === 'income';
    const [expanded, setExpanded] = useState(false);

    return (
        <div className="flex flex-col p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors group">
            {/* Header / Main Row */}
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                    <input type="text" value={data.name} onChange={(e) => onChange('name', e.target.value)} className="flex-1 bg-transparent font-medium text-slate-700 outline-none" placeholder="Name" />
                    <button onClick={onDelete} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500"><Trash2 size={16}/></button>
                </div>
                
                <div className="flex gap-2 items-end">
                    <div className="flex-1 bg-white rounded-lg border border-slate-200 px-2 py-1 flex flex-col">
                        <label className="text-[9px] uppercase text-slate-400 font-bold">Base Amount</label>
                        <input type="number" value={data.amount} onChange={(e) => onChange('amount', e.target.value)} className="outline-none text-sm w-full" />
                    </div>
                    
                    {/* Recurring Toggle */}
                    <button 
                       onClick={() => onChange('isRecurring', !data.isRecurring)}
                       className={`h-9 px-2 rounded-lg border flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${data.isRecurring ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-slate-100 border-slate-200 text-slate-400'}`}
                       title={data.isRecurring ? "Recurring Monthly" : "One-time Event"}
                    >
                       {data.isRecurring ? <Repeat size={14}/> : <CalendarClock size={14}/>}
                    </button>

                    {data.isRecurring && (
                        <div className="w-16 bg-white rounded-lg border border-slate-200 px-2 py-1 flex flex-col">
                            <label className="text-[9px] uppercase text-slate-400 font-bold">{isIncome ? 'Hike%' : 'Infl%'}</label>
                            <input type="number" value={isIncome ? data.annualHike : data.inflation} onChange={(e) => onChange(isIncome ? 'annualHike' : 'inflation', e.target.value)} className="outline-none text-sm w-full" />
                        </div>
                    )}
                </div>

                <div className="flex gap-2 text-xs items-center">
                     <input type="month" value={data.startDate} onChange={(e) => onChange('startDate', e.target.value)} className="bg-transparent text-slate-400 outline-none hover:text-slate-600 w-24" />
                     {data.isRecurring && (
                       <>
                         <span className="text-slate-300">→</span>
                         <input type="month" value={data.endDate} onChange={(e) => onChange('endDate', e.target.value)} className="bg-transparent text-slate-400 outline-none hover:text-slate-600 w-24" />
                       </>
                     )}
                </div>
            </div>

            {/* Expansion for Variations */}
            {data.isRecurring && (
                <div className="mt-2 pt-2 border-t border-slate-100">
                    <button 
                        onClick={() => setExpanded(!expanded)}
                        className="flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-indigo-600 uppercase tracking-wider w-full"
                    >
                        <GitBranch size={12} className={data.variations?.length ? 'text-indigo-500' : ''}/> 
                        {expanded ? 'Hide Variations' : `Variations (${data.variations?.length || 0})`}
                    </button>

                    {expanded && (
                        <div className="mt-2 space-y-2 pl-2 border-l-2 border-slate-200">
                            {data.variations?.map((v: any) => (
                                <div key={v.id} className="flex flex-col gap-1 bg-white p-2 rounded-lg border border-slate-100 shadow-sm relative group/var">
                                    <button onClick={() => onDeleteVar(v.id)} className="absolute top-1 right-1 text-slate-300 hover:text-rose-500 opacity-0 group-hover/var:opacity-100"><X size={12}/></button>
                                    
                                    <div className="flex gap-2">
                                        <input type="month" value={v.start} onChange={(e) => onUpdateVar(v.id, 'start', e.target.value)} className="text-[10px] bg-slate-50 rounded p-1 w-20 border-none outline-none" />
                                        <span className="text-slate-300 text-[10px] self-center">to</span>
                                        <input type="month" value={v.end} onChange={(e) => onUpdateVar(v.id, 'end', e.target.value)} className="text-[10px] bg-slate-50 rounded p-1 w-20 border-none outline-none" />
                                    </div>
                                    
                                    <div className="flex gap-2 items-center">
                                        <select 
                                            value={v.frequency} 
                                            onChange={(e) => onUpdateVar(v.id, 'frequency', e.target.value)}
                                            className="text-[10px] bg-slate-50 rounded p-1 border-none outline-none font-medium text-slate-600 w-16"
                                        >
                                            <option value="once">Once</option>
                                            <option value="daily">Daily</option>
                                            <option value="weekly">Weekly</option>
                                            <option value="monthly">Monthly</option>
                                            <option value="quarterly">Qtrly</option>
                                            <option value="yearly">Yearly</option>
                                        </select>
                                        <select 
                                            value={v.type} 
                                            onChange={(e) => onUpdateVar(v.id, 'type', e.target.value)}
                                            className="text-[10px] bg-slate-50 rounded p-1 border-none outline-none font-medium text-slate-600 w-12"
                                        >
                                            <option value="percent">%</option>
                                            <option value="flat">₹</option>
                                        </select>
                                        <input 
                                            type="number" 
                                            value={v.value} 
                                            onChange={(e) => onUpdateVar(v.id, 'value', e.target.value)} 
                                            className={`text-xs font-bold w-full outline-none ${parseFloat(v.value) < 0 ? 'text-rose-500' : 'text-emerald-500'}`}
                                            placeholder="Value"
                                        />
                                    </div>
                                </div>
                            ))}
                            <button 
                                onClick={onAddVar}
                                className="w-full py-1 text-[10px] text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded border border-dashed border-slate-300 flex justify-center items-center gap-1"
                            >
                                <Plus size={10}/> Add Phase (Henka)
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
