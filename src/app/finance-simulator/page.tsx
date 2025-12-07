'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  LayoutDashboard, Sliders, Table, Settings, 
  TrendingUp, ShieldCheck, AlertTriangle, Activity, CreditCard, 
  Waves, Loader2, CheckCircle2, Cloud, Download, History, X, 
  Save, Sparkles, RotateCcw, Upload, FileJson, User as UserIcon, 
  Zap, ChevronLeft, ChevronRight, ArrowUp, ArrowDown, Trash2, Flag, DollarSign, ArrowRight 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine 
} from 'recharts';
import { 
  TabButton, BentoMetric, InputCard, StreamInput, 
  formatCurrency, formatCompact, formatDate, formatDateMonth, calculateEMI 
} from './components';

const callAI = async (prompt: string) => {
  const response = await fetch('/api/ai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  if (!response.ok) {
    throw new Error('AI request failed');
  }
  const data = await response.json();
  return data.result;
};

const DEMO_USER_ID = 'demo-user-123';
const ITEMS_PER_PAGE = 12;
const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

export default function WealthArchitect() {
  // --- State Management ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentBalance, setCurrentBalance] = useState(500000);
  const [simulationYears, setSimulationYears] = useState(20);
  
  // Financial Entities
  const [investments, setInvestments] = useState<any[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  
  // Metadata & UI State
  const [profileName, setProfileName] = useState('Shiva');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [versionName, setVersionName] = useState('');
  const [isSavingVersion, setIsSavingVersion] = useState(false);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [tempName, setTempName] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isSuggestingName, setIsSuggestingName] = useState(false);
  const [ledgerPage, setLedgerPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [debtAdvice, setDebtAdvice] = useState<Record<string, string>>({}); 
  const [loadingDebt, setLoadingDebt] = useState<string | null>(null);
  
  const [simulationId, setSimulationId] = useState<string | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);

  // --- 1. Load Active Draft (Read) ---
  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch(`/api/simulations?userId=${DEMO_USER_ID}`);
        const data = await res.json();
        
        if (data && data.length > 0) {
          const sim = data[0];
          setSimulationId(sim._id);
          setCurrentBalance(sim.currentBalance);
          setSimulationYears(sim.simulationYears);
          setInvestments(sim.investments || []);
          setIncomes(sim.incomes || []);
          setExpenses(sim.expenses || []);
          setLoans(sim.loans || []);
          setMilestones(sim.milestones || []);
          setProfileName(sim.displayName || 'Shiva');
        } else {
          // Create new simulation if none exists
          const newSimRes = await fetch('/api/simulations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: DEMO_USER_ID,
              displayName: 'Shiva',
              currentBalance: 500000,
              simulationYears: 20
            })
          });
          const newSim = await newSimRes.json();
          setSimulationId(newSim._id);
        }
        setDataLoaded(true);
      } catch (err) {
        console.error("Failed to load data", err);
      }
    };
    
    loadData();
  }, []);

  // --- 2. Save Draft (Write) ---
  useEffect(() => {
    if (!simulationId || !dataLoaded) return;

    const saveData = async () => {
      setSaveStatus('saving');
      try {
        await fetch(`/api/simulations/${simulationId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            currentBalance,
            simulationYears,
            investments,
            incomes,
            expenses,
            loans,
            milestones,
            displayName: profileName
          })
        });
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      } catch (err) {
        console.error("Save failed", err);
        setSaveStatus('error');
      }
    };

    const timeoutId = setTimeout(saveData, 1000);
    return () => clearTimeout(timeoutId);

  }, [currentBalance, simulationYears, investments, incomes, expenses, loans, milestones, profileName, simulationId, dataLoaded]);

  // --- History Management ---
  const fetchHistory = useCallback(async () => {
      if (!simulationId) return;
      try {
          const res = await fetch(`/api/simulations/${simulationId}/versions`);
          const history = await res.json();
          setHistoryList(history);
      } catch (err) {
          console.error("Failed to fetch history", err);
      }
  }, [simulationId]);

  const saveVersion = async () => {
      if (!simulationId || !versionName.trim()) return;
      setIsSavingVersion(true);

      const snapshotData = {
          userId: DEMO_USER_ID,
          versionName,
          data: {
              currentBalance,
              simulationYears,
              investments,
              incomes,
              expenses,
              loans,
              milestones
          }
      };

      try {
          await fetch(`/api/simulations/${simulationId}/versions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(snapshotData)
          });
          setVersionName('');
          fetchHistory(); // Refresh list
      } catch (err) {
          console.error("Failed to save version", err);
      } finally {
          setIsSavingVersion(false);
      }
  };

  const suggestVersionName = async () => {
      setIsSuggestingName(true);
      const dataSummary = { currentBalance, investments, incomes, expenses, loans, milestones, horizon: simulationYears };
      const prompt = `Act as a senior financial advisor (WealthArchitect). Analyze this financial snapshot and suggest a short, creative name (max 4 words) for this version (e.g., "Aggressive Growth", "Debt Free 2030"). Data: ${JSON.stringify(dataSummary)}. Return ONLY the JSON: { "name": "Your Name", "analysis": "One sentence reason" }`;
      
      try {
        const cleanJson = await callAI(prompt);
        try {
            // Extract JSON if wrapped in code blocks
            const jsonStr = cleanJson.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
            const result = JSON.parse(jsonStr);
            console.log("AI Semantic Analysis:", result.analysis);
            setVersionName(result.name);
        } catch (e) {
             console.error("JSON Parse failed, using raw text", e);
             setVersionName("New Version");
        }
      } catch (e) {
        console.error(e);
        setVersionName("Update");
      } finally {
        setIsSuggestingName(false);
      }
    };

  const restoreVersion = (versionData: any) => {
      if (!versionData || !versionData.data) return;
      const { data } = versionData;
      
      if (data.currentBalance !== undefined) setCurrentBalance(data.currentBalance);
      if (data.simulationYears !== undefined) setSimulationYears(data.simulationYears);
      if (data.investments) setInvestments(data.investments);
      if (data.incomes) setIncomes(data.incomes);
      if (data.expenses) setExpenses(data.expenses);
      if (data.loans) setLoans(data.loans);
      if (data.milestones) setMilestones(data.milestones);
      
      setIsHistoryOpen(false);
  };

  useEffect(() => {
      if (isHistoryOpen && simulationId) {
          fetchHistory();
      }
  }, [isHistoryOpen, simulationId, fetchHistory]);


  // --- Profile Handlers ---
  const openProfileEditor = () => {
      setTempName(profileName === 'Shiva' ? '' : profileName);
      setIsEditingProfile(true);
  };

  const saveProfile = () => {
      if (tempName.trim()) {
          setProfileName(tempName);
      }
      setIsEditingProfile(false);
  };

  // --- Data Export/Import Handlers ---
  const handleExport = () => {
    const data = {
      currentBalance,
      simulationYears,
      investments,
      incomes,
      expenses,
      loans,
      milestones,
      displayName: profileName,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wealth_architect_${profileName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = e.target?.result as string;
        const data = JSON.parse(result);
        if (data.currentBalance !== undefined) setCurrentBalance(data.currentBalance);
        if (data.simulationYears !== undefined) setSimulationYears(data.simulationYears);
        if (data.investments) setInvestments(data.investments);
        if (data.incomes) setIncomes(data.incomes);
        if (data.expenses) setExpenses(data.expenses);
        if (data.loans) setLoans(data.loans);
        if (data.milestones) setMilestones(data.milestones);
        if (data.displayName) setProfileName(data.displayName);
        
        setIsDataModalOpen(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        console.error("Invalid JSON file", err);
        alert("Failed to load blueprint. Invalid file format.");
      }
    };
    reader.readAsText(file);
  };

  // --- Actions ---
  const addInvestment = () => setInvestments([...investments, { id: Date.now(), name: 'New Asset', value: 0, annualRoi: 10, allocation: 0 }]);
  const addIncome = () => setIncomes([...incomes, { id: Date.now(), name: 'New Income', amount: 0, startDate: '2025-12', endDate: '2028-12', annualHike: 5, isRecurring: true, variations: [] }]);
  const addExpense = () => setExpenses([...expenses, { id: Date.now(), name: 'New Expense', amount: 0, startDate: '2025-12', endDate: '2028-12', inflation: 6, isRecurring: true, variations: [] }]);
  const addLoan = () => setLoans([...loans, { id: Date.now(), name: 'New Loan', principal: 0, rate: 10, tenure: 12, processingFee: 0, creditedToBank: true, startDate: '2025-12' }]);
  const addMilestone = () => setMilestones([...milestones, { id: Date.now(), name: 'New Goal', cost: 0, date: '2026-01' }]);

  const updateItem = (setter: any, list: any[], id: any, field: string, value: any) => {
    setter(list.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const deleteItem = (setter: any, list: any[], id: any) => {
    setter(list.filter(item => item.id !== id));
  };

  // --- Variation Logic ---
  const addVariation = (setter: any, list: any[], parentId: any) => {
    setter(list.map(item => {
        if (item.id === parentId) {
            const newVar = { id: Date.now(), start: item.startDate, end: item.endDate, value: 0, type: 'percent', frequency: 'monthly' };
            return { ...item, variations: [...(item.variations || []), newVar] };
        }
        return item;
    }));
  };

  const updateVariation = (setter: any, list: any[], parentId: any, varId: any, field: string, value: any) => {
    setter(list.map(item => {
        if (item.id === parentId) {
            return {
                ...item,
                variations: item.variations.map((v: any) => v.id === varId ? { ...v, [field]: value } : v)
            };
        }
        return item;
    }));
  };

  const deleteVariation = (setter: any, list: any[], parentId: any, varId: any) => {
    setter(list.map(item => {
        if (item.id === parentId) {
            return { ...item, variations: item.variations.filter((v: any) => v.id !== varId) };
        }
        return item;
    }));
  };

  const unallocated = 100 - investments.reduce((sum, inv) => sum + (parseFloat(inv.allocation) || 0), 0);

  const generateWealthWisdom = async () => {
    setIsAnalyzing(true);
    const dataSummary = { currentBalance, investments, incomes, expenses, loans, milestones, horizon: simulationYears };
    const prompt = `Act as a senior financial advisor (WealthArchitect). Analyze this financial data for a user named ${profileName}: ${JSON.stringify(dataSummary)} Provide a response in this exact JSON structure: { "score": "Number 1-10", "headline": "Short summary", "analysis": "2-sentence summary", "risks": ["Risk 1", "Risk 2"], "opportunities": ["Opp 1", "Opp 2"], "golden_rule": "One actionable advice." }`;
    try {
      const resultText = await callAI(prompt);
      const cleanText = resultText.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      setAiAnalysis(JSON.parse(cleanText));
    } catch (e) {
      setAiAnalysis({ headline: "Analysis Failed", analysis: "Could not parse AI response.", risks: [], opportunities: [], golden_rule: "Keep saving!", score: 0 });
    }
    setIsAnalyzing(false);
  };

  const analyzeLoan = async (loanId: string) => {
    setLoadingDebt(loanId);
    const loan = loans.find(l => l.id === loanId);
    const avgRoi = investments.reduce((acc, curr) => acc + parseFloat(curr.annualRoi), 0) / (investments.length || 1);
    const prompt = `Analyze: Loan ${loan.name}, Rate ${loan.rate}%, Principal ${loan.principal}. User's Avg ROI ${avgRoi.toFixed(2)}%. Should they PAY OFF or INVEST? One sentence recommendation.`;
    const advice = await callAI(prompt);
    setDebtAdvice(prev => ({ ...prev, [loanId]: advice }));
    setLoadingDebt(null);
  };

  // --- The Simulation Engine ---
  const projectionData = useMemo(() => {
    let monthlyData = [];
    let assetBalances: Record<string, number> = {};
    investments.forEach(inv => { assetBalances[inv.id] = parseFloat(inv.value); });
    let rollingLiquidCash = currentBalance;
    const today = new Date();
    
    for (let i = 0; i < simulationYears * 12; i++) {
      const currentMonthDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const dateStr = currentMonthDate.toISOString().slice(0, 7); 
      const currentMonth = currentMonthDate.getMonth() + 1; // 1-12

      let monthlyIncome = 0;
      let monthlyExpense = 0;
      let monthlyEMI = 0;
      let loanDisbursement = 0;
      let processingFees = 0;
      let milestoneCost = 0;
      let milestoneHit = null;

      incomes.forEach(inc => {
        let applies = false;
        if (inc.isRecurring) {
            applies = dateStr >= inc.startDate && dateStr <= inc.endDate;
        } else {
            applies = dateStr === inc.startDate;
        }

        if (applies) {
          // 1. Calculate Base with Hike
          const start = new Date(inc.startDate);
          const yearsPassed = Math.floor((currentMonthDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365));
          let amount = parseFloat(inc.amount);
          
          if (inc.isRecurring && inc.annualHike) {
             amount = amount * Math.pow(1 + (parseFloat(inc.annualHike)/100), yearsPassed);
          }

          // 2. Apply Variations with Frequency
          if (inc.variations) {
              inc.variations.forEach((v: any) => {
                  if (dateStr >= v.start && dateStr <= v.end) {
                      let multiplier = 0;
                      // Logic for frequency multiplier for a monthly simulation step
                      if (v.frequency === 'daily') multiplier = 30; // approx
                      else if (v.frequency === 'weekly') multiplier = 4; // approx
                      else if (v.frequency === 'monthly') multiplier = 1;
                      else if (v.frequency === 'quarterly') {
                          // Apply only in Jan, Apr, Jul, Oct
                          if ([1, 4, 7, 10].includes(currentMonth)) multiplier = 1;
                      } else if (v.frequency === 'yearly') {
                          // Apply only in the same month as start date
                          const startMonth = new Date(v.start).getMonth() + 1;
                          if (currentMonth === startMonth) multiplier = 1;
                      } else if (v.frequency === 'once') {
                          // Apply only on start date month
                          if (dateStr === v.start) multiplier = 1;
                      }

                      if (multiplier > 0) {
                          const val = parseFloat(v.value);
                          if (v.type === 'percent') {
                              const delta = (amount * (val / 100)) * multiplier;
                              amount += delta;
                          } else {
                              amount += (val * multiplier);
                          }
                      }
                  }
              });
          }
          monthlyIncome += amount;
        }
      });

      expenses.forEach(exp => {
        let applies = false;
        if (exp.isRecurring) {
            applies = dateStr >= exp.startDate && dateStr <= exp.endDate;
        } else {
            applies = dateStr === exp.startDate;
        }

        if (applies) {
          const start = new Date(exp.startDate);
          const yearsPassed = Math.floor((currentMonthDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365));
          let amount = parseFloat(exp.amount);
          
          if (exp.isRecurring && exp.inflation) {
             amount = amount * Math.pow(1 + (parseFloat(exp.inflation)/100), yearsPassed);
          }

          if (exp.variations) {
              exp.variations.forEach((v: any) => {
                  if (dateStr >= v.start && dateStr <= v.end) {
                      let multiplier = 0;
                      if (v.frequency === 'daily') multiplier = 30; 
                      else if (v.frequency === 'weekly') multiplier = 4; 
                      else if (v.frequency === 'monthly') multiplier = 1;
                      else if (v.frequency === 'quarterly') {
                          if ([1, 4, 7, 10].includes(currentMonth)) multiplier = 1;
                      } else if (v.frequency === 'yearly') {
                          const startMonth = new Date(v.start).getMonth() + 1;
                          if (currentMonth === startMonth) multiplier = 1;
                      } else if (v.frequency === 'once') {
                          if (dateStr === v.start) multiplier = 1;
                      }

                      if (multiplier > 0) {
                          const val = parseFloat(v.value);
                          if (v.type === 'percent') {
                              const delta = (amount * (val / 100)) * multiplier;
                              amount += delta;
                          } else {
                              amount += (val * multiplier);
                          }
                      }
                  }
              });
          }
          monthlyExpense += amount;
        }
      });

      loans.forEach(loan => {
        const start = new Date(loan.startDate);
        const end = new Date(start.getFullYear(), start.getMonth() + parseInt(loan.tenure));
        if (dateStr === loan.startDate && loan.creditedToBank) {
          loanDisbursement += parseFloat(loan.principal);
          processingFees += parseFloat(loan.processingFee || 0);
        }
        if (currentMonthDate >= start && currentMonthDate < end) {
          monthlyEMI += calculateEMI(parseFloat(loan.principal), parseFloat(loan.rate), parseFloat(loan.tenure));
        }
      });

      milestones.forEach(m => {
          if (m.date === dateStr) {
              milestoneCost += parseFloat(m.cost);
              milestoneHit = m.name;
          }
      });

      const totalOutflow = monthlyExpense + monthlyEMI + processingFees + milestoneCost;
      const totalInflow = monthlyIncome + loanDisbursement;
      const netCashFlow = totalInflow - totalOutflow;
      
      const monthlyBurn = monthlyExpense + monthlyEMI;
      const safety6m = monthlyBurn * 6;
      const safety3m = monthlyBurn * 3;

      if (netCashFlow > 0) {
        investments.forEach(inv => {
            const allocationAmount = netCashFlow * (parseFloat(inv.allocation || 0) / 100);
            assetBalances[inv.id] += allocationAmount;
        });
        const allocatedSum = investments.reduce((sum, inv) => sum + (parseFloat(inv.allocation || 0)), 0);
        const unallocatedAmount = netCashFlow * ((100 - allocatedSum) / 100);
        rollingLiquidCash += unallocatedAmount;
      } else {
        rollingLiquidCash += netCashFlow; 
      }

      let totalInvestmentsValue = 0;
      investments.forEach(inv => {
          const monthlyRate = parseFloat(inv.annualRoi) / 12 / 100;
          assetBalances[inv.id] += assetBalances[inv.id] * monthlyRate;
          totalInvestmentsValue += assetBalances[inv.id];
      });

      if (rollingLiquidCash > 0) rollingLiquidCash += rollingLiquidCash * (3 / 12 / 100);

      let monthlyEntry: any = {
        month: dateStr,
        income: Math.round(monthlyIncome),
        expense: Math.round(monthlyExpense),
        emi: Math.round(monthlyEMI),
        netFlow: Math.round(netCashFlow),
        balance: Math.round(rollingLiquidCash), 
        totalInvestments: Math.round(totalInvestmentsValue),
        netWorth: Math.round(rollingLiquidCash + totalInvestmentsValue),
        milestoneHit,
        safety6m: Math.round(safety6m),
        safety3m: Math.round(safety3m)
      };

      investments.forEach(inv => { monthlyEntry[`asset_${inv.id}`] = Math.round(assetBalances[inv.id]); });
      monthlyData.push(monthlyEntry);
    }
    return monthlyData;
  }, [currentBalance, investments, incomes, expenses, loans, milestones, simulationYears]);

  const finalState = projectionData[projectionData.length - 1] || {};
  const currentMonthlyExpense = expenses.reduce((acc, curr) => acc + parseFloat(curr.amount), 0) + loans.reduce((acc, curr) => acc + calculateEMI(parseFloat(curr.principal), parseFloat(curr.rate), parseFloat(curr.tenure)), 0);
  const totalLiquidAssets = currentBalance + investments.filter(i => i.name.toLowerCase().includes('cash') || i.name.toLowerCase().includes('liquid')).reduce((acc, curr) => acc + parseFloat(curr.value), 0);
  const runwayMonths = currentMonthlyExpense > 0 ? (totalLiquidAssets / currentMonthlyExpense).toFixed(1) : '∞';

  // --- Chobo (Ledger) Logic ---
  const ledgerData = useMemo(() => {
    return projectionData.map((curr, idx) => {
        const prev = projectionData[idx - 1];
        const prevFlow = prev ? prev.netFlow : 0;
        const diff = curr.netFlow - prevFlow;
        return { ...curr, diff, prevFlow };
    });
  }, [projectionData]);

  const totalPages = Math.ceil(ledgerData.length / ITEMS_PER_PAGE);
  const currentLedgerPageData = ledgerData.slice((ledgerPage - 1) * ITEMS_PER_PAGE, ledgerPage * ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 rounded-lg p-1.5">
               <Waves className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-medium tracking-tight text-slate-900">WealthArchitect</span>
          </div>

          <div className="hidden md:flex items-center gap-1 bg-slate-100/50 p-1 rounded-full border border-slate-200/50">
             <TabButton active={activeTab} id="dashboard" icon={<LayoutDashboard size={16}/>} label="Overview" onClick={setActiveTab}/>
             <TabButton active={activeTab} id="nagare" icon={<Sliders size={16}/>} label="Nagare" onClick={setActiveTab}/>
             <TabButton active={activeTab} id="chobo" icon={<Table size={16}/>} label="Chobo (Ledger)" onClick={setActiveTab}/>
             <TabButton active={activeTab} id="inputs" icon={<Settings size={16}/>} label="Input Studio" onClick={setActiveTab}/>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-medium">
               {saveStatus === 'saving' && <span className="flex items-center gap-1 text-slate-400"><Loader2 className="animate-spin w-3 h-3"/> Saving...</span>}
               {saveStatus === 'saved' && <span className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="w-3 h-3"/> Saved</span>}
               {saveStatus === 'idle' && <span className="flex items-center gap-1 text-slate-300"><Cloud className="w-3 h-3"/> Database Active</span>}
            </div>
            
            {/* Transfer/Sync Buttons */}
            <div className="flex items-center gap-3">
                 <button 
                   onClick={() => setIsDataModalOpen(true)}
                   className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"
                   title="Transfer Data"
                 >
                    <Download size={18} />
                 </button>

                 <button 
                   onClick={() => setIsHistoryOpen(true)}
                   className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"
                   title="History (Rireki)"
                 >
                    <History size={18} />
                 </button>

                 <div className="w-px h-6 bg-slate-200 mx-1"></div>
                 
                 <button 
                   onClick={openProfileEditor}
                   className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold border border-indigo-200 hover:ring-2 hover:ring-indigo-300 transition-all shadow-sm"
                   title="Personalize Profile"
                 >
                    {profileName[0]}
                 </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Tab Bar */}
      <div className="md:hidden flex justify-around bg-white border-b border-slate-200 p-2 sticky top-16 z-40">
         <TabButton active={activeTab} id="dashboard" icon={<LayoutDashboard size={16}/>} label="Dash" onClick={setActiveTab}/>
         <TabButton active={activeTab} id="chobo" icon={<Table size={16}/>} label="Ledger" onClick={setActiveTab}/>
         <TabButton active={activeTab} id="nagare" icon={<Sliders size={16}/>} label="Flow" onClick={setActiveTab}/>
         <TabButton active={activeTab} id="inputs" icon={<Settings size={16}/>} label="Inputs" onClick={setActiveTab}/>
      </div>

      <main className="flex-grow p-6 md:p-8 max-w-7xl mx-auto w-full relative">
        
        {/* --- History Modal (Rireki) --- */}
        {isHistoryOpen && (
           <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-sm animate-fade-in">
              <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-lg m-4 border border-slate-100 h-[80vh] flex flex-col">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <History className="w-6 h-6 text-indigo-500"/> Rireki (Time Travel)
                        </h3>
                        <p className="text-slate-500 text-sm mt-1">Snapshot and restore your financial states.</p>
                    </div>
                    <button onClick={() => setIsHistoryOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
                  </div>

                  {/* Save New Version */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 mb-6">
                      <h4 className="font-semibold text-slate-700 mb-2 flex items-center gap-2 text-sm"><Save size={14}/> Lock Current Version</h4>
                      <div className="flex gap-2">
                          <input 
                             type="text" 
                             value={versionName}
                             onChange={(e) => setVersionName(e.target.value)}
                             className="flex-1 p-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                             placeholder="e.g. Before Car Purchase"
                          />
                          {/* NEW AI BUTTON */}
                          <button
                            onClick={suggestVersionName}
                            disabled={isSuggestingName}
                            className="p-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-lg shadow-sm hover:opacity-90 transition-all disabled:opacity-50"
                            title="Ask AI to name this version"
                          >
                            {isSuggestingName ? <Loader2 className="animate-spin w-4 h-4"/> : <Sparkles size={16}/>}
                          </button>
                          
                          <button 
                             onClick={saveVersion}
                             disabled={isSavingVersion || !versionName.trim()}
                             className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                             {isSavingVersion ? <Loader2 className="animate-spin w-4 h-4"/> : 'Lock'}
                          </button>
                      </div>
                  </div>

                  {/* History List */}
                  <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                      <h4 className="font-bold text-xs text-slate-400 uppercase tracking-widest mb-2">Saved Versions</h4>
                      {historyList.length === 0 ? (
                          <div className="text-center text-slate-400 py-8 text-sm italic">No history yet. Lock a version to start time traveling.</div>
                      ) : (
                          historyList.map((ver) => (
                              <div key={ver._id} className="p-4 bg-white border border-slate-100 rounded-xl hover:border-indigo-200 hover:shadow-md transition-all group">
                                  <div className="flex justify-between items-center mb-1">
                                      <span className="font-semibold text-slate-800">{ver.versionName}</span>
                                      <span className="text-[10px] text-slate-400 font-mono">{formatDate(ver.createdAt)}</span>
                                  </div>
                                  <div className="flex justify-between items-center mt-3">
                                      <div className="text-xs text-slate-500">
                                          Net Worth: <span className="font-medium text-slate-700">{formatCompact(ver.data.investments?.reduce((a: number, b: any) => a + parseFloat(b.value), 0) + ver.data.currentBalance)}</span>
                                      </div>
                                      <button 
                                         onClick={() => restoreVersion(ver)}
                                         className="flex items-center gap-1 text-xs bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg font-medium hover:bg-indigo-100 opacity-0 group-hover:opacity-100 transition-opacity"
                                      >
                                         <RotateCcw size={12}/> Restore
                                      </button>
                                  </div>
                              </div>
                          ))
                      )}
                  </div>
              </div>
           </div>
        )}

        {/* --- Data Management Modal (Iten) --- */}
        {isDataModalOpen && (
           <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-sm animate-fade-in">
              <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-md m-4 border border-slate-100">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <Cloud className="w-6 h-6 text-indigo-500"/> Iten (Transfer)
                        </h3>
                        <p className="text-slate-500 text-sm mt-1">Move your data to another device.</p>
                    </div>
                    <button onClick={() => setIsDataModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
                  </div>

                  <div className="space-y-4">
                      {/* Export Section */}
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                          <h4 className="font-semibold text-slate-700 mb-2 flex items-center gap-2"><Download size={16}/> Export Blueprint</h4>
                          <p className="text-xs text-slate-500 mb-3">Download your entire financial model as a secure file. Keep this safe.</p>
                          <button onClick={handleExport} className="w-full py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm flex justify-center items-center gap-2">
                              Download JSON
                          </button>
                      </div>

                      {/* Import Section */}
                      <div className="p-4 bg-white rounded-xl border border-slate-200 dashed-border relative">
                          <h4 className="font-semibold text-slate-700 mb-2 flex items-center gap-2"><Upload size={16}/> Import Blueprint</h4>
                          <p className="text-xs text-slate-500 mb-3">Restore your data on a new device. This will overwrite current data.</p>
                          <label className="w-full py-2 bg-white border border-slate-300 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 shadow-sm flex justify-center items-center gap-2 cursor-pointer transition-colors">
                              <FileJson size={16}/> Select File
                              <input 
                                type="file" 
                                accept=".json" 
                                ref={fileInputRef} 
                                onChange={handleImport} 
                                className="hidden" 
                              />
                          </label>
                      </div>
                  </div>
              </div>
           </div>
        )}

        {/* --- Profile Editor Modal --- */}
        {isEditingProfile && (
           <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-sm animate-fade-in">
              <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-sm m-4 border border-slate-100">
                  <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                     <UserIcon className="w-5 h-5 text-indigo-500"/> Personalize
                  </h3>
                  <div className="mb-4">
                     <label className="text-xs font-bold text-slate-400 uppercase block mb-2">Display Name</label>
                     <input 
                        type="text" 
                        value={tempName} 
                        onChange={(e) => setTempName(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g. Shiva"
                        autoFocus
                     />
                  </div>
                  <div className="flex justify-end gap-2">
                     <button 
                       onClick={() => setIsEditingProfile(false)}
                       className="px-4 py-2 text-slate-500 hover:bg-slate-50 rounded-lg text-sm"
                     >
                       Cancel
                     </button>
                     <button 
                       onClick={saveProfile}
                       className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-md shadow-indigo-200"
                     >
                       Save Identity
                     </button>
                  </div>
              </div>
           </div>
        )}

        {/* --- AI Analysis Overlay --- */}
        {aiAnalysis && (
          <div className="mb-8 bg-white/60 backdrop-blur-xl rounded-2xl shadow-xl border border-indigo-100/50 overflow-hidden relative animate-fade-in ring-1 ring-black/5">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-lg">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Wealth Wisdom</h2>
                    <p className="text-slate-500 text-xs">Score: <span className="font-bold text-indigo-600">{aiAnalysis.score}/10</span></p>
                  </div>
                </div>
                <button onClick={() => setAiAnalysis(null)} className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="prose prose-sm text-slate-600 max-w-none">
                 <p className="font-medium text-slate-900 text-lg mb-2">&quot;{aiAnalysis.headline}&quot;</p>
                 <p>{aiAnalysis.analysis}</p>
                 <div className="mt-4 bg-amber-50/50 p-3 rounded-lg border border-amber-100 text-amber-900 text-sm italic">
                    <Zap className="w-3 h-3 inline mr-2 text-amber-600"/>
                    {aiAnalysis.golden_rule}
                 </div>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB: DASHBOARD --- */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fade-in">
             <div className="flex justify-between items-end">
                <div>
                   <h2 className="text-3xl font-light text-slate-900">Dashboard</h2>
                   <p className="text-slate-500 mt-1">Your financial simulation for the next {simulationYears} years.</p>
                </div>
                <button 
                  onClick={generateWealthWisdom}
                  disabled={isAnalyzing}
                  className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all hover:scale-105 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed text-sm font-medium"
                >
                  {isAnalyzing ? "Processing..." : <><Sparkles size={16} className="text-yellow-300" /> Analyze</>}
                </button>
             </div>

             {/* Bento Grid Metrics */}
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <BentoMetric title="Net Worth (Projected)" value={formatCurrency(finalState?.netWorth || 0)} icon={<TrendingUp className="text-emerald-500" size={20}/>} sub={`Year ${simulationYears}`}/>
                <BentoMetric 
                    title="Anshin (Runway)" 
                    value={`${runwayMonths} Mo`} 
                    icon={runwayMonths !== '∞' && parseFloat(runwayMonths) < 6 ? <AlertTriangle className="text-amber-500" size={20}/> : <ShieldCheck className="text-indigo-500" size={20}/>} 
                    sub="Survival Time"
                    alert={runwayMonths !== '∞' && parseFloat(runwayMonths) < 6}
                />
                <BentoMetric title="Avg Monthly Flow" value={formatCurrency(projectionData.reduce((acc, curr) => acc + curr.netFlow, 0) / projectionData.length)} icon={<Activity className="text-blue-500" size={20}/>} />
                <BentoMetric title="Total Debt" value={formatCurrency(loans.reduce((acc, curr) => acc + parseFloat(curr.principal), 0))} icon={<CreditCard className="text-rose-500" size={20}/>} />
             </div>

             {/* Main Chart */}
             <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 h-[450px]">
                <div className="flex justify-between items-center mb-6">
                   <h3 className="text-lg font-medium text-slate-800">Wealth Trajectory & Keikai Zones (Safety)</h3>
                   <div className="flex gap-4 text-xs font-medium text-slate-500">
                      <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-500"/>Net Worth</div>
                      <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-sky-400"/>Liquid Cash</div>
                      <div className="hidden md:flex items-center gap-1"><div className="w-3 h-1 bg-amber-400 rounded-full"/>Keikai (6m)</div>
                      <div className="hidden md:flex items-center gap-1"><div className="w-3 h-1 bg-rose-400 rounded-full"/>Kiki (3m)</div>
                   </div>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={projectionData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                    <defs>
                      <linearGradient id="colorNw" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorCash" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="month" hide />
                    <YAxis tickFormatter={(val) => `${val / 100000}L`} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                    <Tooltip 
                      formatter={(value: any, name: any) => {
                          if(name === 'safety6m') return [formatCurrency(value), 'Keikai (6mo Reserve)'];
                          if(name === 'safety3m') return [formatCurrency(value), 'Kiki (3mo Danger)'];
                          return formatCurrency(value);
                      }}
                      contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(8px)', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#1e293b' }}
                      labelStyle={{ color: '#64748b' }}
                    />
                    
                    {milestones.map((m) => (
                        <ReferenceLine 
                            key={m.id} 
                            x={m.date} 
                            stroke="#f59e0b" 
                            strokeDasharray="3 3"
                            label={{ position: 'top', value: m.name, fill: '#d97706', fontSize: 10, fontWeight: 'bold' }} 
                        />
                    ))}

                    <Area type="monotone" dataKey="netWorth" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorNw)" name="Net Worth"/>
                    <Area type="monotone" dataKey="balance" stroke="#38bdf8" strokeWidth={2} fillOpacity={1} fill="url(#colorCash)" name="Liquid Cash"/>
                    <Area type="monotone" dataKey="safety6m" stroke="#fbbf24" strokeWidth={2} strokeDasharray="5 5" fill="none" name="safety6m" />
                    <Area type="monotone" dataKey="safety3m" stroke="#f43f5e" strokeWidth={2} strokeDasharray="2 2" fill="none" name="safety3m" />
                  </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>
        )}

        {/* --- TAB: CHOBO (LEDGER) --- */}
        {activeTab === 'chobo' && (
          <div className="space-y-8 animate-fade-in max-w-5xl mx-auto">
             <div className="flex justify-between items-end">
                <div>
                   <h2 className="text-3xl font-light text-slate-900">Chobo (Ledger)</h2>
                   <p className="text-slate-500 mt-1">Monthly breakdown of your financial simulation.</p>
                </div>
                <div className="flex items-center gap-2">
                   <button 
                      onClick={() => setLedgerPage(Math.max(1, ledgerPage - 1))}
                      disabled={ledgerPage === 1}
                      className="p-2 rounded-full hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent"
                   >
                      <ChevronLeft size={20} />
                   </button>
                   <span className="text-sm font-medium text-slate-600">Page {ledgerPage} of {totalPages}</span>
                   <button 
                      onClick={() => setLedgerPage(Math.min(totalPages, ledgerPage + 1))}
                      disabled={ledgerPage === totalPages}
                      className="p-2 rounded-full hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent"
                   >
                      <ChevronRight size={20} />
                   </button>
                </div>
             </div>

             <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                   <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                         <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Month</th>
                         <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Income</th>
                         <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Expense</th>
                         <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Net Flow</th>
                         <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Trend</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                      {currentLedgerPageData.map((row, idx) => (
                         <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4 text-sm font-medium text-slate-700">{formatDateMonth(row.month)}</td>
                            <td className="p-4 text-sm font-mono text-emerald-600 text-right">+{formatCurrency(row.income)}</td>
                            <td className="p-4 text-sm font-mono text-rose-500 text-right">-{formatCurrency(row.expense + row.emi)}</td>
                            <td className={`p-4 text-sm font-bold font-mono text-right ${row.netFlow >= 0 ? 'text-slate-700' : 'text-rose-600'}`}>
                               {row.netFlow >= 0 ? '+' : ''}{formatCurrency(row.netFlow)}
                            </td>
                            <td className="p-4 text-right">
                               <div className="flex items-center justify-end gap-1">
                                  {row.diff > 0 ? (
                                     <span className="flex items-center text-emerald-500 text-xs font-medium bg-emerald-50 px-2 py-1 rounded-full">
                                        <ArrowUp size={12} className="mr-1"/> {formatCompact(Math.abs(row.diff))}
                                     </span>
                                  ) : row.diff < 0 ? (
                                     <span className="flex items-center text-rose-500 text-xs font-medium bg-rose-50 px-2 py-1 rounded-full">
                                        <ArrowDown size={12} className="mr-1"/> {formatCompact(Math.abs(row.diff))}
                                     </span>
                                  ) : (
                                     <span className="text-slate-300 text-xs">-</span>
                                  )}
                               </div>
                            </td>
                         </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>
        )}

        {/* --- TAB: NAGARE (FLOW) --- */}
        {activeTab === 'nagare' && (
          <div className="space-y-8 animate-fade-in">
             <div className="flex justify-between items-end">
                <div>
                   <h2 className="text-3xl font-light text-slate-900">Nagare (Flow)</h2>
                   <p className="text-slate-500 mt-1">Route your surplus cash into assets.</p>
                </div>
             </div>

             {/* Pipe Visualization Container */}
             <div className="bg-slate-900 rounded-3xl p-8 shadow-2xl relative overflow-hidden min-h-[500px] flex flex-col md:flex-row items-center justify-between gap-8">
                 <div className="absolute inset-0 opacity-20 pointer-events-none" 
                     style={{ backgroundImage: 'radial-gradient(#6366f1 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
                 </div>

                 {/* Left: Source */}
                 <div className="relative z-10 w-full md:w-auto">
                    <div className="bg-white/10 backdrop-blur-md border border-white/10 p-6 rounded-2xl text-center md:text-left">
                       <div className="text-emerald-400 text-xs font-bold uppercase tracking-widest mb-1">Source</div>
                       <div className="text-2xl font-light text-white">Net Surplus</div>
                       <div className="text-white/60 text-sm mt-2">100% Flow</div>
                    </div>
                 </div>

                 {/* Center: Pipes */}
                 <div className="flex-grow h-[300px] w-full relative hidden md:block">
                     <svg className="w-full h-full overflow-visible">
                        <defs>
                           <linearGradient id="pipeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                               <stop offset="0%" stopColor="#10b981" stopOpacity="0.8"/>
                               <stop offset="50%" stopColor="#6366f1" stopOpacity="0.8"/>
                               <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.8"/>
                           </linearGradient>
                        </defs>
                        {investments.map((inv, index) => {
                            const totalH = 300;
                            const step = totalH / (investments.length + 1);
                            const yPos = (index + 1) * step;
                            
                            return (
                                <g key={inv.id}>
                                    <path 
                                        d={`M 0,150 C 150,150 150,${yPos} 100%,${yPos}`} 
                                        fill="none" 
                                        stroke="url(#pipeGrad)" 
                                        strokeWidth={Math.max(1, inv.allocation / 3)} 
                                        strokeOpacity={inv.allocation > 0 ? 0.6 : 0.1}
                                        className="transition-all duration-700 ease-out"
                                        strokeLinecap="round"
                                    />
                                    {inv.allocation > 0 && (
                                        <circle r={3 + (inv.allocation/20)} fill="white" filter="drop-shadow(0 0 4px rgba(255,255,255,0.8))">
                                            <animateMotion 
                                                dur={`${4000 / (inv.allocation || 1) + 2000}ms`} 
                                                repeatCount="indefinite" 
                                                path={`M 0,150 C 150,150 150,${yPos} 100%,${yPos}`} 
                                                keyPoints="0;1"
                                                keyTimes="0;1"
                                                calcMode="linear"
                                            />
                                        </circle>
                                    )}
                                </g>
                            )
                        })}
                     </svg>
                 </div>

                 {/* Right: Controls */}
                 <div className="w-full md:w-96 space-y-4 relative z-10">
                    {investments.map((inv) => (
                       <div key={inv.id} className="bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border border-slate-700/50 group hover:border-indigo-500/50 transition-all">
                          <div className="flex justify-between items-center mb-3">
                             <span className="text-slate-200 font-medium truncate pr-2">{inv.name}</span>
                             <span className="text-indigo-400 font-mono text-sm bg-indigo-500/10 px-2 py-0.5 rounded">{inv.allocation}%</span>
                          </div>
                          <input 
                             type="range"
                             min="0"
                             max="100"
                             value={inv.allocation}
                             onChange={(e) => updateItem(setInvestments, investments, inv.id, 'allocation', parseInt(e.target.value))}
                             className="w-full h-1.5 bg-slate-700 rounded-full appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400"
                          />
                       </div>
                    ))}
                    <div className={`text-center text-xs py-2 px-4 rounded-full border ${unallocated < 0 ? 'bg-rose-900/30 border-rose-800 text-rose-300' : 'bg-emerald-900/30 border-emerald-800 text-emerald-300'}`}>
                        {unallocated < 0 ? `Overflow: ${Math.abs(unallocated)}%` : `Unallocated: ${unallocated}% (To Cash)`}
                    </div>
                 </div>
             </div>

             {/* Accumulation Chart */}
             <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 h-[400px]">
                <h3 className="text-lg font-medium text-slate-800 mb-6">Chikuseki (Accumulation) Breakdown</h3>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={projectionData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                            {investments.map((inv, index) => (
                                <linearGradient key={inv.id} id={`grad_${inv.id}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.1}/>
                                </linearGradient>
                            ))}
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="month" hide />
                        <YAxis tickFormatter={(val) => `${val / 100000}L`} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                        <Tooltip formatter={(value: any) => formatCurrency(value)} contentStyle={{ borderRadius: '12px' }} />
                        {investments.map((inv, index) => (
                            <Area 
                                key={inv.id}
                                type="monotone" 
                                dataKey={`asset_${inv.id}`} 
                                stackId="1" 
                                stroke={COLORS[index % COLORS.length]} 
                                fill={`url(#grad_${inv.id})`} 
                                name={inv.name} 
                            />
                        ))}
                        <Area type="monotone" dataKey="balance" stackId="1" stroke="#cbd5e1" fill="#f1f5f9" name="Cash" />
                    </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>
        )}

        {/* --- TAB: INPUT STUDIO --- */}
        {activeTab === 'inputs' && (
          <div className="space-y-8 animate-fade-in max-w-5xl mx-auto">
             <div className="flex justify-between items-end">
                <div>
                   <h2 className="text-3xl font-light text-slate-900">Input Studio</h2>
                   <p className="text-slate-500 mt-1">Configure your financial variables.</p>
                </div>
                <div className="flex gap-4">
                   <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 flex flex-col">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Liquid Cash</span>
                      <input 
                         type="number" 
                         value={currentBalance} 
                         onChange={(e) => setCurrentBalance(parseFloat(e.target.value) || 0)}
                         className="font-mono font-medium text-slate-700 outline-none w-32" 
                      />
                   </div>
                   <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 flex flex-col">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Years</span>
                      <input 
                         type="number" 
                         value={simulationYears} 
                         onChange={(e) => setSimulationYears(parseFloat(e.target.value) || 1)}
                         className="font-mono font-medium text-slate-700 outline-none w-16" 
                      />
                   </div>
                </div>
             </div>
             
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Col */}
                <div className="space-y-6">
                    <InputCard title="Investments" icon={<TrendingUp size={18}/>} onAdd={addInvestment}>
                        {investments.map(inv => (
                            <div key={inv.id} className="group flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors border-b border-slate-100 last:border-0">
                                <input type="text" value={inv.name} onChange={(e) => updateItem(setInvestments, investments, inv.id, 'name', e.target.value)} className="flex-1 bg-transparent font-medium text-slate-700 outline-none placeholder-slate-300" placeholder="Name" />
                                <input type="number" value={inv.value} onChange={(e) => updateItem(setInvestments, investments, inv.id, 'value', e.target.value)} className="w-20 bg-slate-100 rounded px-2 py-1 text-sm text-right outline-none" placeholder="Value" />
                                <div className="relative w-16">
                                    <input type="number" value={inv.annualRoi} onChange={(e) => updateItem(setInvestments, investments, inv.id, 'annualRoi', e.target.value)} className="w-full bg-slate-100 rounded px-2 py-1 text-sm text-right outline-none" />
                                    <span className="absolute right-6 top-1 text-[10px] text-slate-400">%</span>
                                </div>
                                <button onClick={() => deleteItem(setInvestments, investments, inv.id)} className="opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600"><Trash2 size={16}/></button>
                            </div>
                        ))}
                    </InputCard>

                    <InputCard title="Loans" icon={<CreditCard size={18}/>} onAdd={addLoan}>
                         {loans.map(loan => (
                             <div key={loan.id} className="p-4 bg-rose-50/50 rounded-xl border border-rose-100 mb-2">
                                 <div className="flex justify-between mb-2">
                                     <input type="text" value={loan.name} onChange={(e) => updateItem(setLoans, loans, loan.id, 'name', e.target.value)} className="bg-transparent font-medium text-rose-900 outline-none" />
                                     <button onClick={() => deleteItem(setLoans, loans, loan.id)} className="text-rose-300 hover:text-rose-600"><Trash2 size={16}/></button>
                                 </div>
                                 <div className="grid grid-cols-3 gap-2 text-sm mb-2">
                                     <input type="number" value={loan.principal} onChange={(e) => updateItem(setLoans, loans, loan.id, 'principal', e.target.value)} className="bg-white/50 rounded px-2 py-1 border border-rose-100" placeholder="Principal" />
                                     <input type="number" value={loan.rate} onChange={(e) => updateItem(setLoans, loans, loan.id, 'rate', e.target.value)} className="bg-white/50 rounded px-2 py-1 border border-rose-100" placeholder="Rate %" />
                                     <input type="number" value={loan.tenure} onChange={(e) => updateItem(setLoans, loans, loan.id, 'tenure', e.target.value)} className="bg-white/50 rounded px-2 py-1 border border-rose-100" placeholder="Months" />
                                 </div>
                                 <div className="flex justify-between items-center mt-2">
                                    <button onClick={() => analyzeLoan(loan.id)} className="text-[10px] bg-white border border-rose-200 text-rose-600 px-2 py-1 rounded-full flex items-center gap-1 hover:shadow-sm">
                                        {loadingDebt === loan.id ? '...' : <><Sparkles size={10}/> Optimize</>}
                                    </button>
                                    <div className="text-xs font-mono text-rose-700">EMI: {formatCurrency(calculateEMI(parseFloat(loan.principal), parseFloat(loan.rate), parseFloat(loan.tenure)))}</div>
                                 </div>
                                 {debtAdvice[loan.id] && <div className="mt-2 text-xs bg-white p-2 rounded border border-rose-100 text-rose-800 italic">{debtAdvice[loan.id]}</div>}
                             </div>
                         ))}
                    </InputCard>
                </div>

                {/* Right Col */}
                <div className="space-y-6">
                    <InputCard title="Milestones" icon={<Flag size={18}/>} onAdd={addMilestone}>
                        {milestones.map(m => (
                            <div key={m.id} className="group flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors border-b border-slate-100 last:border-0 bg-amber-50/30">
                                <input type="text" value={m.name} onChange={(e) => updateItem(setMilestones, milestones, m.id, 'name', e.target.value)} className="flex-1 bg-transparent font-medium text-amber-900 outline-none placeholder-amber-300" placeholder="Goal Name" />
                                <input type="number" value={m.cost} onChange={(e) => updateItem(setMilestones, milestones, m.id, 'cost', e.target.value)} className="w-24 bg-white/60 rounded px-2 py-1 text-sm text-right outline-none border border-amber-100" placeholder="Cost" />
                                <input type="month" value={m.date} onChange={(e) => updateItem(setMilestones, milestones, m.id, 'date', e.target.value)} className="bg-transparent text-xs text-slate-500 outline-none" />
                                <button onClick={() => deleteItem(setMilestones, milestones, m.id)} className="opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600"><Trash2 size={16}/></button>
                            </div>
                        ))}
                    </InputCard>

                    <InputCard title="Incomes" icon={<DollarSign size={18}/>} onAdd={addIncome}>
                        {incomes.map(inc => (
                             <StreamInput 
                                key={inc.id} 
                                data={inc} 
                                onChange={(f, v) => updateItem(setIncomes, incomes, inc.id, f, v)} 
                                onDelete={() => deleteItem(setIncomes, incomes, inc.id)} 
                                type="income"
                                onAddVar={() => addVariation(setIncomes, incomes, inc.id)}
                                onUpdateVar={(varId, f, v) => updateVariation(setIncomes, incomes, inc.id, varId, f, v)}
                                onDeleteVar={(varId) => deleteVariation(setIncomes, incomes, inc.id, varId)}
                             />
                        ))}
                    </InputCard>

                    <InputCard title="Expenses" icon={<ArrowRight size={18}/>} onAdd={addExpense}>
                        {expenses.map(exp => (
                             <StreamInput 
                                key={exp.id} 
                                data={exp} 
                                onChange={(f, v) => updateItem(setExpenses, expenses, exp.id, f, v)} 
                                onDelete={() => deleteItem(setExpenses, expenses, exp.id)} 
                                type="expense"
                                onAddVar={() => addVariation(setExpenses, expenses, exp.id)}
                                onUpdateVar={(varId, f, v) => updateVariation(setExpenses, expenses, exp.id, varId, f, v)}
                                onDeleteVar={(varId) => deleteVariation(setExpenses, expenses, exp.id, varId)}
                             />
                        ))}
                    </InputCard>
                </div>
             </div>
          </div>
        )}

      </main>
    </div>
  );
}
