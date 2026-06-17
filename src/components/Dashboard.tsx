import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Percent,
  DollarSign,
  PlusCircle,
  Search,
  Filter,
  RefreshCw,
  LogOut,
  Calendar,
  Layers,
  Sparkles,
  CheckCircle,
  XCircle,
  FileSpreadsheet,
  AlertCircle,
  Edit2,
  Trash2,
  Sun,
  Moon,
  Plus,
  X,
  Menu
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { User } from 'firebase/auth';
import { logout } from '../firebase';
import { Transaction, CashFlowMonth, BudgetItem, ExpenseCategory, IncomeSource } from '../types';
import { createFinanceSpreadsheet } from '../lib/sheets';
import ReactMarkdown from 'react-markdown';

interface DashboardProps {
  user: User;
  accessToken: string;
  spreadsheetId: string;
  onUpdateSpreadsheetId?: (id: string) => void;
}

// Global Category/Source lists as defined in the workbook
const INCOME_SOURCES: IncomeSource[] = [
  'Salary/Wages',
  'Freelance',
  'Business',
  'Investments',
  'Rental Income',
  'Gifts',
  'Refunds',
  'Other Income'
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Transportation',
  'Housing',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Healthcare',
  'Education',
  'Personal Care',
  'Others'
];

const PAYMENT_METHODS = [
  'Mobile Payment',
  'Cash',
  'Bank Transfer',
  'Credit/Debit Card',
  'Digital Wallet',
  'Others'
];

const COLORS = [
  '#2563EB', // blue-600
  '#3B82F6', // blue-500
  '#60A5FA', // blue-400
  '#1D4ED8', // blue-700
  '#1E3A8A', // blue-900
  '#8B5CF6', // violet-500
  '#6366F1', // indigo-500
  '#F59E0B', // amber-500
  '#EF4444', // red-500
  '#475569'  // slate-600
];

export default function Dashboard({ user, accessToken, spreadsheetId, onUpdateSpreadsheetId }: DashboardProps) {
  // Application State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customSpreadsheetId, setCustomSpreadsheetId] = useState(spreadsheetId);

  useEffect(() => {
    setCustomSpreadsheetId(spreadsheetId);
  }, [spreadsheetId]);
  const [sheetsMetadata, setSheetsMetadata] = useState<{ [title: string]: number }>({});
  const [spreadsheetTitle, setSpreadsheetTitle] = useState('Personal Finance');

  // Sheet Auto-creation State
  const [creatingSheet, setCreatingSheet] = useState(false);
  const [creationError, setCreationError] = useState<string | null>(null);

  const handleCreateNewSheet = async () => {
    if (!onUpdateSpreadsheetId) return;
    setCreatingSheet(true);
    setCreationError(null);
    try {
      const newId = await createFinanceSpreadsheet(accessToken);
      setError(null);
      onUpdateSpreadsheetId(newId);
    } catch (err: any) {
      console.error(err);
      setCreationError(err.message || 'Failed to create a new spreadsheet under your account.');
    } finally {
      setCreatingSheet(false);
    }
  };

  // Loaded Transaction State
  const [incomeTransactions, setIncomeTransactions] = useState<Transaction[]>([]);
  const [expenseTransactions, setExpenseTransactions] = useState<Transaction[]>([]);
  const [cashFlowData, setCashFlowData] = useState<CashFlowMonth[]>([]);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);

  // Search/Filters
  const [activeTab, setActiveTab] = useState<'overview' | 'income' | 'expense' | 'ledger'>('overview');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('finance_dark_mode');
    return saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('finance_dark_mode', darkMode ? 'true' : 'false');
  }, [darkMode]);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerCategoryFilter, setLedgerCategoryFilter] = useState('All');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'All' | 'income' | 'expense'>('All');

  // Entry insertion form state
  const [entryType, setEntryType] = useState<'income' | 'expense'>('expense');
  const [entryDate, setEntryDate] = useState(() => {
    const today = new Date();
    const YYYY = today.getFullYear();
    const MM = String(today.getMonth() + 1).padStart(2, '0');
    const DD = String(today.getDate()).padStart(2, '0');
    return `${YYYY}-${MM}-${DD}`;
  });
  const [entryCategoryOrSource, setEntryCategoryOrSource] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [entryAmount, setEntryAmount] = useState('');
  const [entryMethod, setEntryMethod] = useState(PAYMENT_METHODS[0]);
  const [entryDescription, setEntryDescription] = useState('');
  const [entryNotes, setEntryNotes] = useState('');

  // Quick Insertion Modal form state
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [quickType, setQuickType] = useState<'income' | 'expense'>('expense');
  const [quickDate, setQuickDate] = useState(() => {
    const today = new Date();
    const YYYY = today.getFullYear();
    const MM = String(today.getMonth() + 1).padStart(2, '0');
    const DD = String(today.getDate()).padStart(2, '0');
    return `${YYYY}-${MM}-${DD}`;
  });
  const [quickCategoryOrSource, setQuickCategoryOrSource] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [quickAmount, setQuickAmount] = useState('');
  const [quickMethod, setQuickMethod] = useState(PAYMENT_METHODS[0]);
  const [quickDescription, setQuickDescription] = useState('');
  const [quickNotes, setQuickNotes] = useState('');

  // Sync quick categories when entry type changes
  useEffect(() => {
    if (quickType === 'income') {
      setQuickCategoryOrSource(INCOME_SOURCES[0]);
    } else {
      setQuickCategoryOrSource(EXPENSE_CATEGORIES[0]);
    }
  }, [quickType]);

  const openQuickLogModal = () => {
    const today = new Date();
    const YYYY = today.getFullYear();
    const MM = String(today.getMonth() + 1).padStart(2, '0');
    const DD = String(today.getDate()).padStart(2, '0');
    
    setQuickType('expense');
    setQuickDate(`${YYYY}-${MM}-${DD}`);
    setQuickAmount('');
    setQuickMethod(PAYMENT_METHODS[0]);
    setQuickDescription('');
    setQuickNotes('');
    setQuickCategoryOrSource(EXPENSE_CATEGORIES[0]);
    setIsQuickLogOpen(true);
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(quickAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid amount greater than zero.');
      return;
    }
    setPendingTransaction({
      type: quickType,
      date: quickDate,
      categoryOrSource: quickCategoryOrSource,
      amount: amt,
      description: quickDescription || 'unspecified spending',
      method: quickMethod,
      notes: quickNotes
    });
    setIsQuickLogOpen(false);
  };

  // Confirmation overlay for mutations (Workspace guidelines mandate)
  const [pendingTransaction, setPendingTransaction] = useState<{
    type: 'income' | 'expense';
    date: string;
    categoryOrSource: string;
    amount: number;
    description: string;
    method: string;
    notes: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState(false);

  // Edit Transaction states
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editCategoryOrSource, setEditCategoryOrSource] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMethod, setEditMethod] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Transaction states
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [deletingProgress, setDeletingProgress] = useState(false);

  const startEditing = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    // Convert MM/DD/YYYY back to YYYY-MM-DD
    if (transaction.date.includes('/')) {
      const parts = transaction.date.split('/');
      if (parts.length === 3) {
        setEditDate(`${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`);
      } else {
        setEditDate(transaction.date);
      }
    } else {
      setEditDate(transaction.date);
    }
    setEditCategoryOrSource(transaction.categoryOrSource);
    setEditAmount(transaction.amount.toString());
    setEditDescription(transaction.description);
    setEditMethod(transaction.method);
    setEditNotes(transaction.notes || '');
  };

  const commitTransactionEdit = async () => {
    if (!editingTransaction) return;
    const amountVal = parseFloat(editAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert('Amount must be greater than zero.');
      return;
    }
    setSavingEdit(true);
    try {
      const sheetName = editingTransaction.type === 'income' ? 'Daily Income' : 'Daily Expense';
      
      let finalDateStr = editDate;
      if (editDate.includes('-')) {
        const [y, m, d] = editDate.split('-');
        finalDateStr = `${m}/${d}/${y}`;
      }

      const formattedAmountValue = `Ksh${amountVal.toFixed(2)}`;
      const updateRange = `${encodeURIComponent(sheetName)}!A${editingTransaction.rowNumber}:G${editingTransaction.rowNumber}`;
      const payload = {
        values: [
          [
            '', // blank Visual Margin in Column A
            finalDateStr, // Column B
            editCategoryOrSource, // Column C
            editDescription, // Column D
            formattedAmountValue, // Column E
            editMethod, // Column F
            editNotes // Column G
          ]
        ]
      };

      const writeRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${updateRange}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );

      if (!writeRes.ok) {
        throw new Error(`Failed to update cells in Google Sheets (${writeRes.status}).`);
      }

      setEditingTransaction(null);
      fetchData();
    } catch (err: any) {
      console.error(err);
      alert(`Edit failed: ${err.message}`);
    } finally {
      setSavingEdit(false);
    }
  };

  const commitTransactionDelete = async () => {
    if (!deletingTransaction) return;
    setDeletingProgress(true);
    try {
      const sheetName = deletingTransaction.type === 'income' ? 'Daily Income' : 'Daily Expense';
      const sheetId = sheetsMetadata[sheetName];

      if (sheetId === undefined) {
        throw new Error(`Could not find sheet metadata for '${sheetName}' inside sheetsMetadata.`);
      }

      const deleteRequest = {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: sheetId,
                dimension: 'ROWS',
                startIndex: deletingTransaction.rowNumber - 1, // 0-based index
                endIndex: deletingTransaction.rowNumber
              }
            }
          }
        ]
      };

      const batchRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(deleteRequest)
      });

      if (!batchRes.ok) {
        throw new Error(`Failed to delete row in Google Sheets (${batchRes.status}).`);
      }

      setDeletingTransaction(null);
      fetchData();
    } catch (err: any) {
      console.error(err);
      alert(`Delete failed: ${err.message}`);
    } finally {
      setDeletingProgress(false);
    }
  };

  // Gemini AI Insights state
  const [aiInsights, setAiInsights] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Predefined Budgets editing states
  const [editingBudgetCell, setEditingBudgetCell] = useState<BudgetItem | null>(null);
  const [editBudgetVal, setEditBudgetVal] = useState('');
  const [savingBudgetProgress, setSavingBudgetProgress] = useState(false);

  // Monthly Report States
  const [selectedReportMonth, setSelectedReportMonth] = useState('June');
  const [monthlyReport, setMonthlyReport] = useState<string>('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const commitBudgetEdit = async () => {
    if (!editingBudgetCell || !editingBudgetCell.rowNumber) return;
    const amountVal = parseFloat(editBudgetVal);
    if (isNaN(amountVal) || amountVal < 0) {
      alert('Budget limit must be a valid number (greater than or equal to zero).');
      return;
    }
    setSavingBudgetProgress(true);
    try {
      const updateRange = `Yearly%20Summary!F${editingBudgetCell.rowNumber}`;
      const payload = {
        values: [[amountVal]]
      };

      const writeRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${updateRange}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );

      if (!writeRes.ok) {
        throw new Error(`Failed to update budget in Google Sheets (${writeRes.status}).`);
      }

      setEditingBudgetCell(null);
      fetchData(); // Refresh all values in sheet
    } catch (err: any) {
      console.error(err);
      alert(`Budget update failed: ${err.message}`);
    } finally {
      setSavingBudgetProgress(false);
    }
  };

  const generateMonthlyReport = async (targetMonth: string) => {
    setReportLoading(true);
    setReportError(null);
    try {
      // Find cash flow rollup for this month
      const shortName = targetMonth.slice(0, 3).toLowerCase();
      const cashFlowRollup = cashFlowData.find(item => 
        item.month.toLowerCase().startsWith(shortName)
      );

      // Filter transactions for this month
      const monthlyTXs = combinedLedger.filter(tx => {
        if (!tx.date) return false;
        let mVal = -1;
        if (tx.date.includes('/')) {
          const parts = tx.date.split('/');
          if (parts.length >= 1) {
            mVal = parseInt(parts[0], 10) - 1;
          }
        } else if (tx.date.includes('-')) {
          const parts = tx.date.split('-');
          if (parts.length >= 2) {
            mVal = parseInt(parts[1], 10) - 1;
          }
        }
        if (mVal < 0 || mVal > 11) return false;
        const fullMonthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const shortMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return fullMonthNames[mVal] === targetMonth || shortMonthNames[mVal] === targetMonth.slice(0, 3);
      }).map(tx => ({
        type: tx.type,
        date: tx.date,
        categoryOrSource: tx.categoryOrSource,
        description: tx.description,
        amount: tx.amount,
        method: tx.method
      }));

      const payload = {
        month: targetMonth,
        cashFlow: cashFlowRollup ? {
          income: formatCurrency(cashFlowRollup.income),
          expense: formatCurrency(cashFlowRollup.expense),
          netSavings: formatCurrency(cashFlowRollup.netSavings),
          savingsRate: `${cashFlowRollup.savingsRate.toFixed(1)}%`
        } : null,
        transactions: monthlyTXs.slice(0, 50)
      };

      const response = await fetch('/api/monthly-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Proxy AI Server returned status ${response.status}`);
      }

      const resData = await response.json();
      setMonthlyReport(resData.summary);
    } catch (err: any) {
      console.error(err);
      setReportError(err.message || 'Could not generate monthly financial summary.');
    } finally {
      setReportLoading(false);
    }
  };

  const handleMonthReportChange = (month: string) => {
    setSelectedReportMonth(month);
    generateMonthlyReport(month);
  };

  // Trigger monthly report on first load for the default selected month
  useEffect(() => {
    if ((incomeTransactions.length > 0 || expenseTransactions.length > 0) && !monthlyReport && !reportLoading) {
      generateMonthlyReport(selectedReportMonth);
    }
  }, [incomeTransactions.length, expenseTransactions.length]);

  // Helper parser for Currency e.g. "Ksh400.00" -> 400
  const parseAmount = (val: any): number => {
    if (val === undefined || val === null) return 0;
    if (typeof val === 'number') return val;
    const cleanedStr = String(val)
      .replace(/Ksh/gi, '')
      .replace(/[$,\s]/g, '')
      .trim();
    const parsed = parseFloat(cleanedStr);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Helper formatter to display currency nicely as Kenyan Shillings
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2
    })
      .format(amount)
      .replace('KES', 'Ksh');
  };

  // Load spreadsheet data and metadata
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch metadata to get title and sheet IDs
      const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!metaRes.ok) {
        throw new Error(`Failed to load spreadsheet metadata (${metaRes.status}). Verify spreadsheet ID and permissions.`);
      }
      const metaData = await metaRes.json();
      setSpreadsheetTitle(metaData.properties.title);

      const mapping: { [title: string]: number } = {};
      metaData.sheets.forEach((s: any) => {
        mapping[s.properties.title] = s.properties.sheetId;
      });
      setSheetsMetadata(mapping);

      // 2. Fetch Daily Income rows
      const incomeRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Daily%20Income!A2:G200?valueRenderOption=FORMATTED_VALUE`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const incomeData = await incomeRes.json();

      const normalizedIncome: Transaction[] = [];
      if (incomeData.values) {
        incomeData.values.forEach((row: any[], index: number) => {
          // Row layout: A: Spacer, B: Date, C: Source, D: Description, E: Amount, F: Method, G: Notes
          // Remember: A2 is index 0, so row number in spreadsheet is index + 2
          const rowNumber = index + 2;
          const date = row[1];
          const source = row[2];
          const desc = row[3] || '';
          const amtStr = row[4];
          const method = row[5] || '';
          const notes = row[6] || '';

          // Filter out header residuals, total rows, and blanks
          if (date && source && desc !== 'TOTAL' && source !== 'Source' && !String(date).includes('DAILY')) {
            normalizedIncome.push({
              id: `income-${rowNumber}`,
              rowNumber,
              date: String(date),
              type: 'income',
              categoryOrSource: String(source),
              description: String(desc),
              amount: parseAmount(amtStr),
              method: String(method),
              notes: String(notes)
            });
          }
        });
      }
      setIncomeTransactions(normalizedIncome);

      // 3. Fetch Daily Expense rows
      const expenseRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Daily%20Expense!A2:G200?valueRenderOption=FORMATTED_VALUE`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const expenseData = await expenseRes.json();

      const normalizedExpense: Transaction[] = [];
      if (expenseData.values) {
        expenseData.values.forEach((row: any[], index: number) => {
          // Row layout: A: Spacer, B: Date, C: Category, D: Description, E: Amount, F: Payment Method, G: Notes
          const rowNumber = index + 2;
          const date = row[1];
          const category = row[2];
          const desc = row[3] || '';
          const amtStr = row[4];
          const method = row[5] || '';
          const notes = row[6] || '';

          if (date && category && desc !== 'TOTAL' && category !== 'Category' && !String(date).includes('DAILY')) {
            normalizedExpense.push({
              id: `expense-${rowNumber}`,
              rowNumber,
              date: String(date),
              type: 'expense',
              categoryOrSource: String(category),
              description: String(desc),
              amount: parseAmount(amtStr),
              method: String(method),
              notes: String(notes)
            });
          }
        });
      }
      setExpenseTransactions(normalizedExpense);

      // 4. Fetch Monthly Cash Flow data
      const cashflowRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Cash%20Flow!A3:G14?valueRenderOption=FORMATTED_VALUE`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const cashflowVal = await cashflowRes.json();

      const normalizedCashFlow: CashFlowMonth[] = [];
      if (cashflowVal.values) {
        cashflowVal.values.forEach((row: any[]) => {
          const month = row[1];
          const incStr = row[2];
          const expStr = row[3];
          const netStr = row[4];
          const cumStr = row[5];
          const rateStr = row[6];

          if (month && month !== 'ANNUAL TOTAL' && month !== 'MONTHLY AVG') {
            const rawRate = String(rateStr).replace('%', '').trim();
            normalizedCashFlow.push({
              month: String(month),
              income: parseAmount(incStr),
              expense: parseAmount(expStr),
              netSavings: parseAmount(netStr),
              cumulativeSavings: parseAmount(cumStr),
              savingsRate: parseFloat(rawRate) || 0
            });
          }
        });
      }

      // Generate completely live and dynamic in-memory rollups from ledger logs
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const shortMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      const getMonthIndexFromDate = (dateStr: string): number => {
        if (!dateStr) return -1;
        const s = String(dateStr).trim();
        if (s.includes('/')) {
          const parts = s.split('/');
          if (parts.length >= 1) {
            const parsed = parseInt(parts[0], 10);
            if (!isNaN(parsed) && parsed >= 1 && parsed <= 12) return parsed - 1;
          }
        }
        if (s.includes('-')) {
          const parts = s.split('-');
          if (parts.length >= 2) {
            const part1 = parseInt(parts[0], 10);
            const part2 = parseInt(parts[1], 10);
            if (!isNaN(part2) && part2 >= 1 && part2 <= 12) return part2 - 1;
            if (!isNaN(part1) && part1 >= 1 && part1 <= 12) return part1 - 1;
          }
        }
        const d = new Date(s);
        if (!isNaN(d.getTime())) {
          return d.getMonth();
        }
        return -1;
      };

      const liveMonthlyMap = monthNames.map((m, idx) => ({
        month: m,
        shortMonth: shortMonthNames[idx],
        income: 0,
        expense: 0
      }));

      normalizedIncome.forEach(tx => {
        const idx = getMonthIndexFromDate(tx.date);
        if (idx >= 0 && idx < 12) {
          liveMonthlyMap[idx].income += tx.amount;
        }
      });

      normalizedExpense.forEach(tx => {
        const idx = getMonthIndexFromDate(tx.date);
        if (idx >= 0 && idx < 12) {
          liveMonthlyMap[idx].expense += tx.amount;
        }
      });

      // Construct live timeline
      const finalMonthlyFlows = monthNames.map((fullMonth, idx) => {
        const sheetRec = normalizedCashFlow.find(r => 
          r.month.trim().toLowerCase() === fullMonth.toLowerCase() || 
          r.month.trim().toLowerCase() === shortMonthNames[idx].toLowerCase()
        );

        const liveInc = liveMonthlyMap[idx].income;
        const liveExp = liveMonthlyMap[idx].expense;

        // If live ledger has entries, prioritize them. 
        // If not, fall back to sheet record if it exists, or zero.
        const mergedInc = (liveInc > 0 || liveExp > 0) ? liveInc : (sheetRec ? sheetRec.income : 0);
        const mergedExp = (liveInc > 0 || liveExp > 0) ? liveExp : (sheetRec ? sheetRec.expense : 0);

        return {
          month: shortMonthNames[idx], // standard abbreviation for layout spacing
          income: mergedInc,
          expense: mergedExp,
          netSavings: mergedInc - mergedExp,
          cumulativeSavings: 0, // computed next
          savingsRate: mergedInc > 0 ? ((mergedInc - mergedExp) / mergedInc) * 100 : 0
        };
      });

      // Compute cumulative values
      let runningCumulative = 0;
      finalMonthlyFlows.forEach(m => {
        runningCumulative += m.netSavings;
        m.cumulativeSavings = runningCumulative;
      });

      setCashFlowData(finalMonthlyFlows);

      // 5. Fetch Yearly Summary for custom category budgets
      const yearlyRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Yearly%20Summary!A2:H12?valueRenderOption=FORMATTED_VALUE`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const yearlyVal = await yearlyRes.json();

      const normalizedBudgets: BudgetItem[] = [];
      if (yearlyVal.values) {
        yearlyVal.values.forEach((row: any[], rowIndex: number) => {
          const categoryName = row[1];
          const actualStr = row[4];
          const budgetStr = row[5];
          const varStr = row[6];
          const pctStr = row[7];

          // Make sure it is a valid core expense category
          if (categoryName && EXPENSE_CATEGORIES.includes(categoryName as any)) {
            const rawPct = String(pctStr).replace('%', '').trim();
            normalizedBudgets.push({
              category: categoryName as ExpenseCategory,
              budget: parseAmount(budgetStr),
              actual: parseAmount(actualStr),
              variance: parseAmount(varStr),
              percentage: parseFloat(rawPct) || 0,
              rowNumber: 2 + rowIndex
            });
          }
        });
      }
      setBudgetItems(normalizedBudgets);

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while loading data from the Google Sheet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initSpreadsheet = async () => {
      // If it is the default placeholder ID, automatically create a brand new private finance sheet in user's Drive
      if (spreadsheetId === '1bD1KBmmfDx6hIi_ab2k5lvR4JyR2XWfV') {
        setCreatingSheet(true);
        setLoading(true);
        setError(null);
        try {
          const newId = await createFinanceSpreadsheet(accessToken);
          if (onUpdateSpreadsheetId) {
            onUpdateSpreadsheetId(newId);
          }
        } catch (err: any) {
          console.error('Failed to auto-create user spreadsheet:', err);
          setError(`Failed to automatically create your personal Finance Spreadsheet inside your Google Drive: ${err.message || err}. Please try creating or connecting one manually.`);
        } finally {
          setCreatingSheet(false);
          setLoading(false);
        }
      } else {
        fetchData();
      }
    };

    initSpreadsheet();
  }, [spreadsheetId, accessToken]);

  // Handle entry type shift
  useEffect(() => {
    if (entryType === 'income') {
      setEntryCategoryOrSource(INCOME_SOURCES[0]);
    } else {
      setEntryCategoryOrSource(EXPENSE_CATEGORIES[0]);
    }
  }, [entryType]);

  // Cumulative Metrics for YTD
  const ytdMetrics = useMemo(() => {
    const totalIncome = incomeTransactions.reduce((acc, curr) => acc + curr.amount, 0);
    const totalExpense = expenseTransactions.reduce((acc, curr) => acc + curr.amount, 0);
    const netSavings = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

    return {
      totalIncome,
      totalExpense,
      netSavings,
      savingsRate
    };
  }, [incomeTransactions, expenseTransactions]);

  // Spend Category Aggregation YTD
  const spendByCategory = useMemo(() => {
    const aggs: { [cat: string]: number } = {};
    EXPENSE_CATEGORIES.forEach(cat => {
      aggs[cat] = 0;
    });

    expenseTransactions.forEach(item => {
      const cat = item.categoryOrSource;
      if (aggs[cat] !== undefined) {
        aggs[cat] += item.amount;
      } else {
        aggs['Others'] = (aggs['Others'] || 0) + item.amount;
      }
    });

    return Object.entries(aggs)
      .map(([name, value]) => ({ name, value }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [expenseTransactions]);

  // Income Source Aggregation YTD
  const incomeBySource = useMemo(() => {
    const aggs: { [source: string]: number } = {};
    INCOME_SOURCES.forEach(src => {
      aggs[src] = 0;
    });

    incomeTransactions.forEach(item => {
      const src = item.categoryOrSource;
      if (aggs[src] !== undefined) {
        aggs[src] += item.amount;
      } else {
        aggs['Other Income'] = (aggs['Other Income'] || 0) + item.amount;
      }
    });

    return Object.entries(aggs)
      .map(([name, value]) => ({ name, value }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [incomeTransactions]);

  // Combined ledger list for transaction search & filter
  const combinedLedger = useMemo(() => {
    const combined = [
      ...incomeTransactions.map(t => ({ ...t, displayType: 'Income' as const })),
      ...expenseTransactions.map(t => ({ ...t, displayType: 'Expense' as const }))
    ];

    // Sorting: Newest date first
    return combined.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      if (dateA !== dateB) return dateB - dateA;
      return b.rowNumber - a.rowNumber;
    });
  }, [incomeTransactions, expenseTransactions]);

  // Filtered ledger view
  const filteredLedger = useMemo(() => {
    return combinedLedger.filter(item => {
      const matchesSearch =
        item.description.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
        item.categoryOrSource.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
        (item.notes && item.notes.toLowerCase().includes(ledgerSearch.toLowerCase()));

      const matchesType =
        ledgerTypeFilter === 'All' ||
        (ledgerTypeFilter === 'income' && item.type === 'income') ||
        (ledgerTypeFilter === 'expense' && item.type === 'expense');

      const matchesCategory =
        ledgerCategoryFilter === 'All' ||
        item.categoryOrSource === ledgerCategoryFilter;

      return matchesSearch && matchesType && matchesCategory;
    });
  }, [combinedLedger, ledgerSearch, ledgerTypeFilter, ledgerCategoryFilter]);

  // Ask Gemini Server for personalized smart insights
  const fetchAIInsights = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const formattedBudgets = budgetItems.map(item => ({
        category: item.category,
        budget: formatCurrency(item.budget),
        spending: formatCurrency(item.actual),
        variance: formatCurrency(item.variance)
      }));

      const payload = {
        metricsYTD: {
          totalIncome: formatCurrency(ytdMetrics.totalIncome),
          totalExpense: formatCurrency(ytdMetrics.totalExpense),
          netSavings: formatCurrency(ytdMetrics.netSavings),
          savingsRate: `${ytdMetrics.savingsRate.toFixed(1)}%`
        },
        majorExpenses: spendByCategory.map(item => ({
          category: item.name,
          amount: formatCurrency(item.value),
          ratio: `${((item.value / ytdMetrics.totalExpense) * 100).toFixed(1)}%`
        })),
        sourceOfIncome: incomeBySource.map(item => ({
          source: item.name,
          amount: formatCurrency(item.value)
        })),
        budgets: formattedBudgets
      };

      const response = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summaryData: payload })
      });

      if (!response.ok) {
        throw new Error(`Proxy AI Server returned status ${response.status}`);
      }

      const resData = await response.json();
      setAiInsights(resData.insights);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'Could not fetch intelligent insights.');
    } finally {
      setAiLoading(false);
    }
  };

  // Trigger AI Insights on first real data load
  useEffect(() => {
    if (incomeTransactions.length > 0 || expenseTransactions.length > 0) {
      fetchAIInsights();
    }
  }, [incomeTransactions.length, expenseTransactions.length]);

  // Handles adding daily input locally to verify form and saving state for Google Sheets
  const triggerAddTransactionPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(entryAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid amount greater than zero.');
      return;
    }

    // Set the state which triggers the beautiful confirmation dialog (MANDATORY oauth flow requirement)
    setPendingTransaction({
      type: entryType,
      date: entryDate,
      categoryOrSource: entryCategoryOrSource,
      amount: amt,
      description: entryDescription || 'unspecified spending',
      method: entryMethod,
      notes: entryNotes
    });
  };

  // Commits transaction to Google Sheets
  const commitTransactionToSheets = async () => {
    if (!pendingTransaction) return;
    setSubmitting(true);
    setCommitSuccess(false);

    try {
      const sheetName = pendingTransaction.type === 'income' ? 'Daily Income' : 'Daily Expense';
      const sheetId = sheetsMetadata[sheetName];

      if (sheetId === undefined) {
        throw new Error(`Could not find sheet metadata for '${sheetName}' in your spreadsheet.`);
      }

      // Step 1: Read the entire sheet to determine where the TOTAL row is
      const response = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1:G150`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok) {
        throw new Error(`Could not read sheet values to locate TOTAL row (${response.status})`);
      }
      const data = await response.json();
      const rows: any[][] = data.values || [];

      // Find the "TOTAL" row (1-based sheet row number matches index + 1)
      let totalRowIndex = -1;
      for (let i = 0; i < rows.length; i++) {
        const c3 = rows[i][3];
        const c4 = rows[i][4];
        if (c3 === 'TOTAL' || c4 === 'TOTAL' || (rows[i].some(cell => String(cell).toUpperCase() === 'TOTAL'))) {
          totalRowIndex = i; // 0-based index
          break;
        }
      }

      // If we cannot locate a TOTAL row, we will append to the end of the data rows
      let targetRowNumber = rows.length + 1;

      if (totalRowIndex !== -1) {
        // We found the TOTAL row!
        targetRowNumber = totalRowIndex + 1; // 1-based index (insert right where TOTAL is, shifting it down)

        // Step 2: Use batchUpdate to push the TOTAL row down by inserting a new empty row
        const insertRequest = {
          requests: [
            {
              insertDimension: {
                range: {
                  sheetId: sheetId,
                  dimension: 'ROWS',
                  startIndex: totalRowIndex, // 0-based: index where empty row will be added
                  endIndex: totalRowIndex + 1
                },
                inheritFromBefore: true
              }
            }
          ]
        };

        const batchRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(insertRequest)
        });

        if (!batchRes.ok) {
          throw new Error(`Failed to insert row in Google Sheets (${batchRes.status}). Check editor permissions.`);
        }
      }

      // Format Date: e.g. YYYY-MM-DD -> MM/DD/YYYY to match spreadsheet standard
      const [yearStr, monthStr, dayStr] = pendingTransaction.date.split('-');
      const formattedDate = `${monthStr}/${dayStr}/${yearStr}`;

      // Value format for currency: "Ksh400.00"
      const formattedAmountValue = `Ksh${pendingTransaction.amount.toFixed(2)}`;

      // Step 3: Write transaction cell entries into the newly inserted row
      const updateRange = `${encodeURIComponent(sheetName)}!A${targetRowNumber}:G${targetRowNumber}`;
      const payload = {
        values: [
          [
            '', // blank Visual Margin in Column A
            formattedDate, // Column B
            pendingTransaction.categoryOrSource, // Column C
            pendingTransaction.description, // Column D
            formattedAmountValue, // Column E
            pendingTransaction.method, // Column F
            pendingTransaction.notes // Column G
          ]
        ]
      };

      const writeRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${updateRange}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );

      if (!writeRes.ok) {
        throw new Error(`Failed to update cells in Google Sheets (${writeRes.status}).`);
      }

      // Success! Clear state & show feedback
      setCommitSuccess(true);
      setEntryDescription('');
      setEntryAmount('');
      setEntryNotes('');

      // Refresh standard list immediately from spreadsheet
      setTimeout(() => {
        setPendingTransaction(null);
        setCommitSuccess(false);
        fetchData();
      }, 1500);

    } catch (err: any) {
      console.error(err);
      alert(`Sheets update failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen font-sans flex overflow-hidden transition-colors duration-200 ${
      darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Mobile Drawer Slide-out Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div 
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" 
          />
          
          {/* Drawer content */}
          <aside className={`relative flex w-72 max-w-[80vw] h-full flex-col shrink-0 z-50 transition-colors duration-200 animate-in slide-in-from-left duration-200 ${
            darkMode ? 'bg-slate-900 border-r border-slate-800 text-slate-200' : 'bg-white border-r border-slate-200 text-slate-900'
          }`}>
            <div className={`p-5 border-b flex items-center justify-between ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-600 rounded-lg text-white">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <span className={`font-bold text-sm tracking-wider uppercase ${
                  darkMode ? 'text-white' : 'text-slate-800'
                }`}>
                  My Accountant
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-250 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 overflow-y-auto">
              <div className={`px-4 mb-2 text-xs font-bold uppercase tracking-wider ${
                darkMode ? 'text-slate-500' : 'text-slate-400'
              }`}>Main Views</div>
              <button
                onClick={() => {
                  setActiveTab('overview');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
                  activeTab === 'overview'
                    ? darkMode
                      ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                      : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                    : darkMode
                    ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                    : 'border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                Tactical Overview
              </button>
              <button
                onClick={() => {
                  setActiveTab('income');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
                  activeTab === 'income'
                    ? darkMode
                      ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                      : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                    : darkMode
                    ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                    : 'border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                Income Flows
              </button>
              <button
                onClick={() => {
                  setActiveTab('expense');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
                  activeTab === 'expense'
                    ? darkMode
                      ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                      : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                    : darkMode
                    ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                    : 'border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                Expense Breakdowns
              </button>
              <button
                onClick={() => {
                  setActiveTab('ledger');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
                  activeTab === 'ledger'
                    ? darkMode
                      ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                      : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                    : darkMode
                    ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                    : 'border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                Transactional Ledger
              </button>
            </nav>

            <div className={`p-4 border-t ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className={`rounded-lg p-3 flex items-center gap-3 mb-3 shrink-0 ${
                darkMode ? 'bg-slate-800/80 text-slate-250' : 'bg-slate-100'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold font-sans text-xs uppercase shrink-0 ${
                  darkMode ? 'bg-blue-950/60 text-blue-300' : 'bg-blue-100 text-blue-800'
                }`}>
                  {user.displayName ? user.displayName.slice(0, 2) : 'OP'}
                </div>
                <div className="text-xs min-w-0 flex-1">
                  <p className={`font-semibold truncate ${darkMode ? 'text-slate-100' : 'text-slate-850'}`}>{user.displayName || user.email}</p>
                  <p className={`uppercase tracking-tighter text-[10px] font-bold ${darkMode ? 'text-slate-500' : 'text-slate-500'}`}>Active Operator</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 text-red-600 bg-red-50 hover:bg-red-100 active:bg-red-200 rounded-md font-semibold transition cursor-pointer text-xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                Disconnect Account
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Sidebar Navigation - Desktop only */}
      <aside className={`hidden lg:flex w-64 border-r flex-col shrink-0 h-screen transition-colors duration-200 ${
        darkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200'
      }`}>
        <div className={`p-6 border-b ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <span className={`font-bold text-base tracking-wider uppercase ${
              darkMode ? 'text-white' : 'text-slate-800'
            }`}>
              My Accountant
            </span>
          </div>
        </div>
        <nav className="flex-1 py-4">
          <div className={`px-4 mb-2 text-xs font-bold uppercase tracking-wider ${
            darkMode ? 'text-slate-500' : 'text-slate-400'
          }`}>Main Views</div>
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
              activeTab === 'overview'
                ? darkMode
                  ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                  : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                : darkMode
                ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                : 'border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            Tactical Overview
          </button>
          <button
            onClick={() => setActiveTab('income')}
            className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
              activeTab === 'income'
                ? darkMode
                  ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                  : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                : darkMode
                ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                : 'border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            Income Flows
          </button>
          <button
            onClick={() => setActiveTab('expense')}
            className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
              activeTab === 'expense'
                ? darkMode
                  ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                  : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                : darkMode
                ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                : 'border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            Expense Breakdowns
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`w-full flex items-center gap-3 px-6 py-3 border-r-4 transition-all text-left text-sm cursor-pointer ${
              activeTab === 'ledger'
                ? darkMode
                  ? 'bg-blue-950/30 border-blue-500 text-blue-400 font-semibold'
                  : 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                : darkMode
                ? 'border-transparent text-slate-400 hover:bg-slate-800/60'
                : 'border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            Transactional Ledger
          </button>
        </nav>
        <div className={`p-4 border-t ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className={`rounded-lg p-3 flex items-center gap-3 ${
            darkMode ? 'bg-slate-800/80 text-slate-250' : 'bg-slate-100'
          }`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold font-sans text-xs uppercase shrink-0 ${
              darkMode ? 'bg-blue-950/60 text-blue-300' : 'bg-blue-100 text-blue-800'
            }`}>
              {user.displayName ? user.displayName.slice(0, 2) : 'OP'}
            </div>
            <div className="text-xs min-w-0">
              <p className={`font-semibold truncate ${darkMode ? 'text-slate-100' : 'text-slate-850'}`}>{user.displayName || user.email}</p>
              <p className={`uppercase tracking-tighter text-[10px] font-bold ${darkMode ? 'text-slate-500' : 'text-slate-500'}`}>Active Operator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className={`flex-1 flex flex-col h-screen overflow-y-auto ${
        darkMode ? 'bg-slate-950' : 'bg-slate-50'
      }`}>
        {/* Dynamic Header */}
        <header className={`border-b sticky top-0 z-30 shadow-xs transition-colors duration-200 ${
          darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-705 text-slate-700 dark:text-slate-200 rounded-lg flex items-center justify-center lg:hidden cursor-pointer shadow-xs transition"
                title="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="p-2 bg-blue-600 rounded-lg text-white hidden sm:flex items-center justify-center lg:hidden">
                <FileSpreadsheet id="sheets-logo" className="w-5 h-5" />
              </div>
              <div>
                <h1 className={`text-lg font-bold tracking-tight flex items-center gap-2 ${
                  darkMode ? 'text-white' : 'text-slate-900'
                }`}>
                  {spreadsheetTitle}
                </h1>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className={`text-xs font-mono font-medium ${
                    darkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    ID: {spreadsheetId.slice(0, 15)}...
                  </p>
                  {onUpdateSpreadsheetId && (
                    <button
                      type="button"
                      disabled={creatingSheet}
                      onClick={handleCreateNewSheet}
                      className={`text-[10px] disabled:text-slate-500 disabled:no-underline font-semibold underline flex items-center gap-1 cursor-pointer transition ${
                        darkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-750'
                      }`}
                    >
                      {creatingSheet ? (
                        <>
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <PlusCircle className="w-2.5 h-2.5" />
                          New Spreadsheet
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 flex-wrap md:flex-nowrap justify-start md:justify-end w-full md:w-auto text-xs mt-1 md:mt-0">
              <span className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase tracking-wider ${
                darkMode ? 'bg-green-950/50 text-green-400 border border-green-905' : 'bg-green-100 text-green-700'
              }`}>Connected</span>

              {/* Add Transaction Button */}
              <button
                type="button"
                onClick={openQuickLogModal}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg font-bold transition cursor-pointer shadow-xs border border-transparent select-none duration-150 transform active:scale-95 text-xs shrink-0"
                title="Add Income or Expense Entry"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3px]" />
                <span className="hidden md:inline">Add Entry</span>
              </button>
              
              {/* Dark Mode Toggle */}
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold transition cursor-pointer select-none ${
                  darkMode 
                    ? 'text-yellow-400 bg-slate-800 hover:bg-slate-700 active:bg-slate-755 border-slate-700' 
                    : 'text-slate-700 bg-slate-100 hover:bg-slate-200 active:bg-slate-305 border-slate-200'
                }`}
                title={darkMode ? 'Switch to Light Mode' : 'Switch to High-Contrast Dark Mode'}
              >
                {darkMode ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                    <span className="hidden md:inline">Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-indigo-600 fill-indigo-100" />
                    <span className="hidden md:inline">Dark</span>
                  </>
                )}
              </button>

              {/* Refresh */}
              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold transition cursor-pointer ${
                  darkMode
                    ? 'text-slate-200 bg-slate-850 hover:bg-slate-800 active:bg-slate-755 border-slate-750'
                    : 'text-slate-700 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 border-slate-200'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline">Refresh</span>
              </button>

              {/* Logout */}
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-red-600 bg-red-50 hover:bg-red-100 active:bg-red-200 rounded-lg font-semibold transition cursor-pointer border border-red-105 dark:border-transparent"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Disconnect</span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Tabs - Only shown on screens where sidebar is hidden */}
        <div className={`lg:hidden flex border-b px-4 py-1.5 gap-1 overflow-x-auto scroller-hidden ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
        }`}>
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 font-bold text-xs transition border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? darkMode ? 'border-blue-500 text-blue-400' : 'border-blue-600 text-blue-600'
                : darkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Tactical Overview
          </button>
          <button
            onClick={() => setActiveTab('income')}
            className={`px-4 py-2 font-bold text-xs transition border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'income'
                ? darkMode ? 'border-blue-500 text-blue-400' : 'border-blue-600 text-blue-600'
                : darkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Income Flows
          </button>
          <button
            onClick={() => setActiveTab('expense')}
            className={`px-4 py-2 font-bold text-xs transition border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'expense'
                ? darkMode ? 'border-blue-500 text-blue-400' : 'border-blue-600 text-blue-600'
                : darkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Expense Breakdowns
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`px-4 py-2 font-bold text-xs transition border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'ledger'
                ? darkMode ? 'border-blue-500 text-blue-400' : 'border-blue-600 text-blue-600'
                : darkMode ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Transactional Ledger
          </button>
        </div>

        {/* Main Content Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {error ? (
            <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-3 text-red-600 border-b border-slate-100 pb-4">
                <AlertCircle className="w-6 h-6 shrink-0" />
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Google Sheet Connection Error</h3>
                  <p className="text-xs text-slate-500">Failed to establish data streams with Google Workspace</p>
                </div>
              </div>

              <div className="p-4 bg-red-50 border border-red-100 rounded-xl space-y-2">
                <span className="text-[10px] font-bold text-red-800 uppercase tracking-wider font-mono">Technical Error Details</span>
                <p className="text-xs text-red-700 leading-relaxed font-mono whitespace-pre-line">{error}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase font-mono tracking-wider mb-2">
                    Active Spreadsheet Identifier
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Paste your Spreadsheet ID (e.g. 1BxiMVs0X...)"
                      value={customSpreadsheetId}
                      onChange={(e) => setCustomSpreadsheetId(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const cleaned = customSpreadsheetId.trim();
                        if (cleaned && onUpdateSpreadsheetId) {
                          setError(null);
                          setLoading(true);
                          onUpdateSpreadsheetId(cleaned);
                        }
                      }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-xs font-bold rounded-xl text-white transition cursor-pointer shadow-sm shrink-0"
                    >
                      Save & Connect
                    </button>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <FileSpreadsheet className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">Don't have a spreadsheet in your Google Drive?</h4>
                      <p className="text-[11px] text-slate-600 font-medium leading-relaxed mt-0.5">
                        We can generate a pre-formatted Personal Finance workbook under your account loaded with default budgets, dynamic monthly formulas, and automated tabs: <code className="font-mono text-[9px] bg-white px-1 py-0.5 border rounded">Daily Income</code>, <code className="font-mono text-[9px] bg-white px-1 py-0.5 border rounded">Daily Expense</code>, etc.
                      </p>
                    </div>
                  </div>
                  
                  {creationError && (
                    <div className="p-2.5 bg-red-100 border border-red-200 rounded-lg text-red-700 text-[11px] font-mono leading-relaxed">
                      {creationError}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={creatingSheet}
                    onClick={handleCreateNewSheet}
                    className="w-full py-2 bg-blue-650 hover:bg-blue-700 disabled:bg-blue-300 active:bg-blue-850 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    {creatingSheet ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Generating Template Spreadsheet...
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-3.5 h-3.5" />
                        Create Spreadsheet in My Google Drive
                      </>
                    )}
                  </button>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400 font-semibold">Logged in as {user.email}</span>
                  <button
                    onClick={fetchData}
                    className="text-xs font-bold text-blue-600 hover:text-blue-750 underline"
                  >
                    Retry Connection
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-4">
                <h4 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider">Troubleshooting Connection Guide</h4>
                <ol className="space-y-3.5 text-xs text-slate-600 font-semibold list-decimal pl-4">
                  <li>
                    <span className="text-slate-800">Identify the correct Spreadsheet ID:</span>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-relaxed">
                      Open your Google Spreadsheet in the browser. Look at the URL structure:
                      <br />
                      <code className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono text-[10px] break-all block my-1">
                        https://docs.google.com/spreadsheets/d/<span className="font-bold text-blue-600">[spreadsheetId]</span>/edit
                      </code>
                      Copy the long sequence of characters between <code className="font-mono text-[10px]">/d/</code> and <code className="font-mono text-[10px]">/edit</code> and paste it above.
                    </p>
                  </li>
                  <li>
                    <span className="text-slate-800">Assign viewer or editor permissions:</span>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-relaxed">
                      Verify that your signed-in Google account (<span className="font-mono font-bold text-slate-700">{user.email}</span>) has viewer or editor access to this Google Sheet. If it is private to another account, you will get an authentication or metadata error.
                    </p>
                  </li>
                  <li>
                    <span className="text-slate-800">Verify Sheet format and tab names:</span>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-relaxed">
                      Make sure your target spreadsheet contains the required sheets (tabs) with their corresponding exact names: <code className="font-mono text-[10px]">Daily Income</code>, <code className="font-mono text-[10px]">Daily Expense</code>, <code className="font-mono text-[10px]">Cash Flow</code>, and <code className="font-mono text-[10px]">Yearly Summary</code>.
                    </p>
                  </li>
                </ol>
              </div>
            </div>
          ) : creatingSheet ? (
            <div className="max-w-md mx-auto text-center py-16 px-6 bg-white rounded-2xl border border-slate-200 shadow-md space-y-6">
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
                <FileSpreadsheet className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-900">Setting Up Your Google Sheet</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  We are automatically creating and formatting a brand-new private <span className="text-slate-850">Personal Finance Spreadsheet</span> inside your Google Drive (<span className="text-slate-700 font-mono font-bold">{user.email}</span>).
                </p>
              </div>
              <div className="flex justify-center items-center gap-2 text-xs font-bold text-blue-600 font-mono">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>Creating tabs, table structures, and layout formulas...</span>
              </div>
            </div>
          ) : loading ? (
          // Grid loading skeletal screen
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-slate-200/80 rounded-xl" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 h-[340px] bg-slate-200/80 rounded-xl" />
              <div className="h-[340px] bg-slate-200/80 rounded-xl" />
            </div>
          </div>
        ) : (
          <>
            {/* KPI Cards Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase font-mono">
                    Income YTD
                  </span>
                  <h3 className="text-2xl font-bold font-mono text-slate-900 mt-1">
                    {formatCurrency(ytdMetrics.totalIncome)}
                  </h3>
                  <div className="text-xs text-blue-600 mt-1 flex items-center gap-1 font-semibold">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Active logs: {incomeTransactions.length}</span>
                  </div>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase font-mono">
                    Expenses YTD
                  </span>
                  <h3 className="text-2xl font-bold font-mono text-slate-900 mt-1">
                    {formatCurrency(ytdMetrics.totalExpense)}
                  </h3>
                  <div className="text-xs text-red-600 mt-1 flex items-center gap-1 font-semibold">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>Active logs: {expenseTransactions.length}</span>
                  </div>
                </div>
                <div className="p-3 bg-red-50 rounded-lg text-red-600">
                  <TrendingDown className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase font-mono">
                    Net Savings
                  </span>
                  <h3 className={`text-2xl font-bold font-mono mt-1 ${ytdMetrics.netSavings >= 0 ? 'text-slate-900' : 'text-red-700'}`}>
                    {formatCurrency(ytdMetrics.netSavings)}
                  </h3>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-mono font-semibold">
                    <PlusCircle className="w-3.5 h-3.5 text-slate-400" />
                    <span>Annual Retained Capital</span>
                  </div>
                </div>
                <div className={`p-3 rounded-lg ${ytdMetrics.netSavings >= 0 ? 'bg-sky-50 text-sky-600' : 'bg-red-50 text-red-600'}`}>
                  <DollarSign className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase font-mono">
                    Savings Rate
                  </span>
                  <h3 className={`text-2xl font-bold font-mono mt-1 ${
                    ytdMetrics.savingsRate >= 20 ? 'text-blue-600' : ytdMetrics.savingsRate >= 10 ? 'text-amber-500' : 'text-red-600'
                  }`}>
                    {ytdMetrics.savingsRate.toFixed(1)}%
                  </h3>
                  <div className="text-xs text-slate-500 mt-1 font-semibold">
                    <span>Target: 20.0%+ threshold</span>
                  </div>
                </div>
                <div className={`p-3 rounded-lg ${
                  ytdMetrics.savingsRate >= 20 ? 'bg-blue-50 text-blue-600' : ytdMetrics.savingsRate >= 10 ? 'bg-amber-50 text-amber-500' : 'bg-red-50 text-red-600'
                }`}>
                  <Percent className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* TAB CONTENT: Tactical Overview */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 1. Main Trend Cashflow Chart */}
                <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                    <div>
                      <h4 className="font-semibold text-slate-800 text-sm">Monthly Cash Flow Rollups</h4>
                      <p className="text-xs text-slate-500">Live dynamic rollups fetched directly from Cash Flow sheet tab</p>
                    </div>
                    <span className="text-[10px] font-semibold uppercase bg-slate-100 px-2 py-0.5 rounded-md font-mono text-slate-500">
                      Jan-Dec Area Summary
                    </span>
                  </div>
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={cashFlowData}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                            <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#EF4444" stopOpacity={0.15}/>
                            <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                        <YAxis 
                          stroke="#94A3B8" 
                          fontSize={11} 
                          tickLine={false} 
                          axisLine={false}
                          tickFormatter={(v) => `Ksh${(v/1000).toFixed(0)}k`} 
                        />
                        <Tooltip 
                          formatter={(value) => [formatCurrency(Number(value)), '']}
                          contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                        />
                        <Legend />
                        <Area 
                          type="monotone" 
                          dataKey="income" 
                          name="Total Income" 
                          stroke="#2563EB" 
                          fillOpacity={1} 
                          fill="url(#colorIncome)" 
                          strokeWidth={2}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="expense" 
                          name="Total Expense" 
                          stroke="#EF4444" 
                          fillOpacity={1} 
                          fill="url(#colorExpense)" 
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 2. Rapid Log Form (Updates Sheet Automatically) */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                      <PlusCircle className="w-5 h-5 text-blue-650" />
                      <div>
                        <h4 className="font-semibold text-slate-800 text-sm">Add New Entry</h4>
                        <p className="text-xs text-slate-400">Pushes inputs live into spreadsheet cells</p>
                      </div>
                    </div>

                    <form onSubmit={triggerAddTransactionPrompt} className="space-y-4">
                      {/* Segment Type Selector */}
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase font-mono tracking-wider">
                          Flow Segment
                        </label>
                        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setEntryType('expense')}
                            className={`py-1.5 text-xs text-center font-semibold rounded-md transition cursor-pointer ${
                              entryType === 'expense'
                                ? 'bg-white text-red-600 shadow-xs font-semibold'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Expense Item
                          </button>
                          <button
                            type="button"
                            onClick={() => setEntryType('income')}
                            className={`py-1.5 text-xs text-center font-semibold rounded-md transition cursor-pointer ${
                              entryType === 'income'
                                ? 'bg-white text-blue-600 shadow-xs font-semibold'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Income Item
                          </button>
                        </div>
                      </div>

                      {/* Date & Amount */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-550 mb-1 font-mono uppercase">
                            Date
                          </label>
                          <input
                            type="date"
                            required
                            value={entryDate}
                            onChange={(e) => setEntryDate(e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-550 mb-1 font-mono uppercase">
                            Amount (Ksh)
                          </label>
                          <input
                            type="number"
                            step="any"
                            required
                            placeholder="0.00"
                            value={entryAmount}
                            onChange={(e) => setEntryAmount(e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 font-mono focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      {/* Select Category/Source */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-550 mb-1 font-mono uppercase">
                          {entryType === 'income' ? 'Income Source' : 'Expense Category'}
                        </label>
                        <select
                          value={entryCategoryOrSource}
                          onChange={(e) => setEntryCategoryOrSource(e.target.value)}
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden font-medium"
                        >
                          {entryType === 'income'
                            ? INCOME_SOURCES.map((src) => (
                                <option key={src} value={src}>
                                  {src}
                                </option>
                              ))
                            : EXPENSE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                        </select>
                      </div>

                      {/* Method & Description */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-550 mb-1 font-mono uppercase">
                            {entryType === 'income' ? 'Access Method' : 'Payment Mode'}
                          </label>
                          <select
                            value={entryMethod}
                            onChange={(e) => setEntryMethod(e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden font-medium"
                          >
                            {PAYMENT_METHODS.map((method) => (
                              <option key={method} value={method}>
                                {method}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-550 mb-1 font-mono uppercase">
                            Descriptor
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Fare to work"
                            value={entryDescription}
                            onChange={(e) => setEntryDescription(e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      {/* Optional Notes */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-550 mb-1 font-mono uppercase">
                          Notes / Details
                        </label>
                        <input
                          type="text"
                          placeholder="Supplemental details (Optional)"
                          value={entryNotes}
                          onChange={(e) => setEntryNotes(e.target.value)}
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-xs rounded-lg transition shadow-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" />
                        Log Row Entry
                      </button>
                    </form>
                  </div>
                </div>

                {/* 3. Spending by Category (Horizontal Bar Graphic) */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                    <div>
                      <h4 className="font-semibold text-slate-800 text-sm">YTD Spending by Category Chart</h4>
                      <p className="text-xs text-slate-500">Live aggregate of all logged expense outflows</p>
                    </div>
                    <span className="text-[10px] font-semibold uppercase bg-red-50 text-red-700 px-2.5 py-0.5 rounded-md font-mono">
                      Expense Chart
                    </span>
                  </div>
                  {spendByCategory.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-12">
                      <TrendingDown className="w-10 h-10 stroke-1 text-slate-300 animate-bounce" />
                      <p className="text-xs mt-2 font-medium">No spending logged yet.</p>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={spendByCategory}
                          layout="vertical"
                          margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                          <XAxis type="number" stroke="#94A3B8" fontSize={11} tickLine={false} tickFormatter={(v) => `Ksh${v}`} />
                          <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={11} tickLine={false} width={100} />
                          <Tooltip 
                            formatter={(v) => formatCurrency(Number(v))}
                            contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                          />
                          <Bar dataKey="value" name="Logged Outflow" fill="#EF4444" radius={[0, 4, 4, 0]} barSize={16}>
                            {spendByCategory.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* 4. Mini Financial Summary / Status Metrics */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                      <RefreshCw className="w-5 h-5 text-emerald-650" />
                      <div>
                        <h4 className="font-semibold text-slate-800 text-sm">Budget Cap & Burn Progress</h4>
                        <p className="text-xs text-slate-400">YTD relative consumption rate</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-150 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Aggregate Savings Rate</span>
                          <span className="text-lg font-bold text-slate-850 font-mono">
                            {ytdMetrics.savingsRate.toFixed(1)}%
                          </span>
                        </div>
                        <div className={`p-2 rounded-full ${ytdMetrics.savingsRate > 20 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                          <Percent className="w-5 h-5" />
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-155 flex flex-col gap-1 text-slate-705">
                        <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">Consumption Pace</span>
                        <div className="text-xs font-semibold">
                          Spending is <span className="font-bold text-red-600">{((ytdMetrics.totalExpense / (ytdMetrics.totalIncome || 1)) * 100).toFixed(0)}%</span> of dynamic income.
                        </div>
                        <span className="text-[10px] text-slate-450 leading-relaxed font-semibold">
                          Total Outflows: <span className="font-bold">{formatCurrency(ytdMetrics.totalExpense)}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400 italic font-mono uppercase tracking-wide">
                    Connected live via Google Sheets API
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Income Flows */}
            {activeTab === 'income' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Income Source Breakdowns Chart */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">Income Stream Proportions (YTD)</h4>
                    <p className="text-xs text-slate-500 pb-4">Visualization of primary revenue streams</p>
                  </div>
                  {incomeBySource.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-12">
                      <TrendingUp className="w-12 h-12 stroke-1 text-slate-300" />
                      <p className="text-xs mt-2">No active income streams logged yet.</p>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-[300px] flex flex-col justify-between">
                      <div className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={incomeBySource}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={85}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {incomeBySource.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs pt-4 border-t border-slate-100">
                        {incomeBySource.map((item, idx) => (
                          <div key={item.name} className="flex items-center gap-2">
                            <span 
                              className="w-2.5 h-2.5 rounded-full shrink-0" 
                              style={{ backgroundColor: COLORS[idx % COLORS.length] }} 
                            />
                            <span className="text-slate-600 truncate font-medium">{item.name}</span>
                            <span className="text-slate-500 font-mono ml-auto">
                              {((item.value / ytdMetrics.totalIncome) * 100).toFixed(0)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Income details and listing */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">Recent Income Entries</h4>
                    <p className="text-xs text-slate-400 pb-3">Latest transaction logs in Daily Income tab</p>
                    {incomeTransactions.length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">No income records available.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
                        {incomeTransactions.slice(0, 10).map((t) => (
                          <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800 truncate">{t.description}</p>
                              <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                                <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-mono font-medium">
                                  {t.categoryOrSource}
                                </span>
                                <span>{t.date}</span>
                              </div>
                            </div>
                            <div className="text-right ml-4 shrink-0">
                              <p className="font-bold text-emerald-600 font-mono">+{formatCurrency(t.amount)}</p>
                              <span className="text-[10px] text-slate-400 font-mono">{t.method}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Expense Breakdowns */}
            {activeTab === 'expense' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Expense Allocation Pie Chart */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">Expense Composition by Category</h4>
                    <p className="text-xs text-slate-500 pb-4">Relative allocation of capital outflows YTD</p>
                  </div>
                  {spendByCategory.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-12">
                      <TrendingDown className="w-12 h-12 stroke-1 text-slate-300" />
                      <p className="text-xs mt-2">No active outputs logged yet.</p>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-[300px] flex flex-col justify-between">
                      <div className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={spendByCategory}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={85}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {spendByCategory.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs pt-4 border-t border-slate-100">
                        {spendByCategory.map((item, idx) => (
                          <div key={item.name} className="flex items-center gap-2">
                            <span 
                              className="w-2.5 h-2.5 rounded-full shrink-0" 
                              style={{ backgroundColor: COLORS[idx % COLORS.length] }} 
                            />
                            <span className="text-slate-600 truncate font-medium">{item.name}</span>
                            <span className="text-slate-500 font-mono ml-auto">
                              {((item.value / ytdMetrics.totalExpense) * 100).toFixed(0)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Expense details and live budget limits list */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col gap-6 justify-between">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">Predefined Budgets & Consumption</h4>
                    <p className="text-xs text-slate-400 pb-3">Spend limits vs actual totals parsed from Yearly Summary</p>
                    
                    {budgetItems.length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">No categories budget mapped in Yearly Summary.</p>
                    ) : (
                      <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                        {budgetItems.map((b) => {
                          const budgetCap = b.budget;
                          const actualSpend = b.actual;
                          const ratio = budgetCap > 0 ? (actualSpend / budgetCap) * 100 : 0;
                          
                          // determine color of bars
                          const barColor = ratio > 100 ? 'bg-red-500' : ratio > 80 ? 'bg-amber-500' : 'bg-emerald-500';

                          return (
                            <div key={b.category} className="text-xs space-y-1.5 rounded-lg border border-slate-50 p-2 hover:bg-slate-50/50 transition duration-150">
                              <div className="flex justify-between items-center text-[11px]">
                                <span className="font-semibold text-slate-700">{b.category}</span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-slate-500 font-mono">
                                    {formatCurrency(actualSpend)} / {budgetCap > 0 ? formatCurrency(budgetCap) : 'No Limit'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingBudgetCell(b);
                                      setEditBudgetVal(b.budget.toString());
                                    }}
                                    className="p-1 text-slate-400 hover:text-blue-600 rounded cursor-pointer transition hover:bg-slate-100"
                                    title={`Edit ${b.category} budget limit`}
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${barColor}`} 
                                  style={{ width: `${Math.min(ratio || (actualSpend > 0 ? 100 : 0), 100)}%` }} 
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Transactional Ledger */}
            {activeTab === 'ledger' && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                {/* Search Bar / Filters */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search ledger descriptor, category, source..."
                      value={ledgerSearch}
                      onChange={(e) => setLedgerSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-600 focus:border-blue-600 font-medium"
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    {/* Flow Filter */}
                    <div className="flex border border-slate-200 rounded-lg bg-slate-50 p-1 shrink-0 font-semibold">
                      <button
                        onClick={() => setLedgerTypeFilter('All')}
                        className={`px-3 py-1 text-[11px] rounded transition-all cursor-pointer ${
                          ledgerTypeFilter === 'All'
                            ? 'bg-white text-slate-850 shadow-xs font-semibold'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        All
                      </button>
                      <button
                        onClick={() => setLedgerTypeFilter('income')}
                        className={`px-3 py-1 text-[11px] rounded transition-all cursor-pointer ${
                          ledgerTypeFilter === 'income'
                            ? 'bg-blue-600 text-white shadow-xs font-semibold'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Income
                      </button>
                      <button
                        onClick={() => setLedgerTypeFilter('expense')}
                        className={`px-3 py-1 text-[11px] rounded transition-all cursor-pointer ${
                          ledgerTypeFilter === 'expense'
                            ? 'bg-red-500 text-white shadow-xs font-semibold'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Expenses
                      </button>
                    </div>

                    {/* Predefined Categories Filter */}
                    <select
                      value={ledgerCategoryFilter}
                      onChange={(e) => setLedgerCategoryFilter(e.target.value)}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-hidden font-medium"
                    >
                      <option value="All">All Categories</option>
                      <optgroup label="Income Sources">
                        {INCOME_SOURCES.map(src => (
                          <option key={src} value={src}>{src}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Expense Categories">
                        {EXPENSE_CATEGORIES.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>

                {/* Ledger dynamic table */}
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full border-collapse text-left text-xs text-slate-700">
                    <thead className="bg-slate-100 text-[10px] text-slate-400 font-mono tracking-wider uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Category/Source</th>
                        <th className="px-4 py-3">Descriptor</th>
                        <th className="px-4 py-3">Manner</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Spreadsheet Row</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {filteredLedger.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                            No transactions matched active filters.
                          </td>
                        </tr>
                      ) : (
                        filteredLedger.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50/70 transition">
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase font-mono ${
                                row.type === 'income' 
                                  ? 'bg-blue-50 text-blue-705' 
                                  : 'bg-red-50 text-red-700'
                              }`}>
                                {row.displayType}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-500 font-mono">{row.date}</td>
                            <td className="px-4 py-3 font-semibold text-slate-900">{row.categoryOrSource}</td>
                            <td className="px-4 py-3 italic max-w-xs truncate">{row.description}</td>
                            <td className="px-4 py-3 text-slate-500 text-[11px] font-mono">{row.method}</td>
                            <td className={`px-4 py-3 text-right font-bold font-mono text-sm ${
                              row.type === 'income' ? 'text-blue-600' : 'text-slate-900'
                            }`}>
                              {row.type === 'income' ? '+' : '-'}{formatCurrency(row.amount)}
                            </td>
                            <td className="px-4 py-3 text-slate-400 font-mono">Row #{row.rowNumber}</td>
                            <td className="px-4 py-3 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => startEditing(row)}
                                  className="p-1 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded transition cursor-pointer"
                                  title="Edit Entry"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingTransaction(row)}
                                  className="p-1 text-slate-600 hover:text-red-650 hover:bg-slate-100 rounded transition cursor-pointer"
                                  title="Delete Entry"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Segment: Gemini AI Monthly Summary Report Card */}
            {(incomeTransactions.length > 0 || expenseTransactions.length > 0) && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold tracking-wider uppercase font-mono">
                      <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
                      Gemini Financial Reporting Service
                    </div>
                    <h4 className="text-base font-bold text-slate-900">Monthly AI Financial Report</h4>
                    <p className="text-xs text-slate-500">
                      Deep context analyzer synthesizing all Cash Flow rollups and ledger entries
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-start gap-2 sm:self-end">
                    <label className="text-[10px] text-slate-400 font-mono font-bold uppercase whitespace-nowrap">Target Month:</label>
                    <select
                      value={selectedReportMonth}
                      onChange={(e) => handleMonthReportChange(e.target.value)}
                      disabled={reportLoading}
                      className="bg-slate-50 border border-slate-200 text-slate-800 rounded-lg py-1.5 px-3 font-semibold text-xs focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                    >
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {reportLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-3">
                    <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                    <p className="text-xs text-indigo-600 font-mono font-semibold animate-pulse uppercase tracking-wider">
                      Analyzing workbook ledgers...
                    </p>
                  </div>
                ) : reportError ? (
                  <div className="p-4 bg-red-50 border border-red-150 text-red-700 rounded-lg text-xs font-medium">
                    {reportError}
                    <button
                      type="button"
                      onClick={() => generateMonthlyReport(selectedReportMonth)}
                      className="mt-2 block font-bold text-red-800 underline hover:text-red-950 cursor-pointer"
                    >
                      Retry Generation
                    </button>
                  </div>
                ) : monthlyReport ? (
                  <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-100/80">
                    <div className="prose prose-slate max-w-none text-[11px] text-slate-700 leading-relaxed space-y-2">
                      <ReactMarkdown components={{
                        p: ({node, ...props}) => <p className="mb-2.5 text-[12px] leading-relaxed text-slate-650" {...props} />,
                        h1: ({node, ...props}) => <h1 className="text-sm font-bold text-slate-900 mt-4 mb-2 first:mt-1 font-sans border-b border-slate-200 pb-1 flex items-center" {...props} />,
                        h2: ({node, ...props}) => <h2 className="text-xs font-bold text-slate-800 mt-3 mb-1.5 uppercase tracking-wide font-mono" {...props} />,
                        h3: ({node, ...props}) => <h3 className="text-xs font-semibold text-slate-800 mt-2.5 mb-1" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-2.5 space-y-1.5 text-[11px]" {...props} />,
                        ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-2.5 space-y-1.5 text-[11px]" {...props} />,
                        li: ({node, ...props}) => <li className="text-[11.5px] text-slate-605" {...props} />,
                        strong: ({node, ...props}) => <strong className="font-bold text-slate-900" {...props} />,
                        em: ({node, ...props}) => <em className="italic text-slate-500" {...props} />
                      }}>
                        {monthlyReport}
                      </ReactMarkdown>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                    <p className="text-xs">No report compiled yet for {selectedReportMonth}.</p>
                    <button
                      type="button"
                      onClick={() => generateMonthlyReport(selectedReportMonth)}
                      className="mt-3 px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700 cursor-pointer transition"
                    >
                      Compile Financial Report
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Segment: Gemini AI Personal Finance Strategist Card */}
            {(incomeTransactions.length > 0 || expenseTransactions.length > 0) && (
              <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold tracking-wider uppercase font-mono">
                    <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
                    Autonomous Gemini strategist
                  </div>
                  <h4 className="text-lg font-bold text-white">AI Financial Health Snapshot</h4>
                  
                  {aiLoading ? (
                    <div className="space-y-2 py-2 animate-pulse">
                      <div className="h-4 bg-slate-800 rounded w-5/6" />
                      <div className="h-4 bg-slate-800 rounded w-full" />
                      <div className="h-4 bg-slate-800 rounded w-4/5" />
                    </div>
                  ) : aiError ? (
                    <p className="text-xs text-red-300 italic">{aiError}</p>
                  ) : (
                    <div className="text-xs text-slate-300 leading-relaxed font-sans prose prose-invert max-w-none font-medium">
                      <div className="whitespace-pre-line text-slate-200">
                        {aiInsights ? aiInsights : 'Extracting metrics trends... Tap refresh to recalculate.'}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={fetchAIInsights}
                  disabled={aiLoading}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-705 active:bg-slate-655 text-white font-bold text-xs border border-slate-750 rounded-lg shrink-0 transition flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                  Regenerate Analysis
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center mt-6">
        <p className="text-[10px] text-slate-400 font-mono tracking-wide uppercase font-semibold">
          Google Workspace Integration • Protected via Sandboxed Tokens
        </p>
      </footer>

      {/* MANDATORY OAUTH CONTEXT EXPLICIT CONFIRMATION DIALOG/MODAL OVERLAY */}
      {pendingTransaction && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-2.5 text-slate-900 border-b border-slate-100 pb-3">
              <PlusCircle className={`w-6 h-6 ${pendingTransaction.type === 'income' ? 'text-blue-600' : 'text-red-500'}`} />
              <div>
                <h3 className="font-bold text-base text-slate-900">Authorize Workspace Amendment</h3>
                <p className="text-xs text-slate-400 font-semibold">Direct write into Google Sheet</p>
              </div>
            </div>

            {commitSuccess ? (
              <div className="py-6 text-center space-y-2.5">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full mx-auto flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-blue-600" />
                </div>
                <h4 className="font-bold text-slate-800 text-sm">Transaction Committed!</h4>
                <p className="text-xs text-slate-400 font-medium font-semibold">Values have been pushed live into Google Sheets. Recalculating charts...</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                  You are making an explicit request to modify your connected Google Sheet. Please confirm the cell entries to write below:
                </p>

                <div className="bg-slate-50 rounded-lg p-3 text-xs font-mono space-y-1.5 border border-slate-100">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Spreadsheet:</span>
                    <span className="text-slate-800 font-semibold">{spreadsheetTitle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sheet:</span>
                    <span className="text-slate-800 font-semibold">{pendingTransaction.type === 'income' ? 'Daily Income' : 'Daily Expense'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Date Logged:</span>
                    <span className="text-slate-800 font-semibold">{pendingTransaction.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Source/Cat:</span>
                    <span className="text-slate-800 font-semibold">{pendingTransaction.categoryOrSource}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Descriptor:</span>
                    <span className="text-slate-800 font-semibold italic">"{pendingTransaction.description}"</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Payment Mode:</span>
                    <span className="text-slate-800 font-semibold">{pendingTransaction.method}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 mt-2.5 pt-1.5 font-bold">
                    <span className="text-slate-500">Log Amount:</span>
                    <span className={pendingTransaction.type === 'income' ? 'text-blue-600' : 'text-slate-900'}>
                      {pendingTransaction.type === 'income' ? '+' : '-'}{formatCurrency(pendingTransaction.amount)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3 pt-2 font-semibold">
                  <button
                    onClick={() => setPendingTransaction(null)}
                    disabled={submitting}
                    className="flex-1 py-1.5 text-center text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition"
                  >
                    Cancel Action
                  </button>
                  <button
                    onClick={commitTransactionToSheets}
                    disabled={submitting}
                    className="flex-1 py-1.5 text-center text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg cursor-pointer transition flex items-center justify-center gap-1"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Writing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-3.5 h-3.5" />
                        Confirm Write
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL OVERLAY */}
      {editingTransaction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-55">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xl max-w-md w-full space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-blue-600" />
                Edit Item (SpreadSheet Row #{editingTransaction.rowNumber})
              </h4>
              <button
                type="button"
                onClick={() => setEditingTransaction(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Type</label>
                <input
                  type="text"
                  disabled
                  value={editingTransaction.type === 'income' ? 'Income Stream' : 'Expense Outflow'}
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2 font-mono text-slate-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Date</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Category / Source</label>
                <select
                  value={editCategoryOrSource}
                  onChange={(e) => setEditCategoryOrSource(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium text-slate-700 focus:outline-hidden"
                >
                  {editingTransaction.type === 'income'
                    ? INCOME_SOURCES.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))
                    : EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Amount</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold">Ksh</span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="w-full pl-10 pr-3 bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono text-slate-705 focus:outline-hidden focus:ring-1 focus:ring-blue-600 focus:border-blue-600 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Descriptor</label>
                <input
                  type="text"
                  placeholder="Flow description..."
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Manner / Payment Method</label>
                <select
                  value={editMethod}
                  onChange={(e) => setEditMethod(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium text-slate-700 focus:outline-hidden"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Notes</label>
                <input
                  type="text"
                  placeholder="Additional metadata..."
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium text-slate-705 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingTransaction(null)}
                className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg font-bold text-xs cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={commitTransactionEdit}
                className="flex-1 py-2 bg-blue-650 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-lg font-bold text-xs cursor-pointer transition flex items-center justify-center gap-1.5"
              >
                {savingEdit ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION OVERLAY */}
      {deletingTransaction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-55">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xl max-w-sm w-full space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Delete Spreadsheet Row?</h4>
              <p className="text-xs text-slate-500 leading-normal font-semibold">
                Are you sure you want to delete <span className="font-bold text-slate-700">Row #{deletingTransaction.rowNumber}</span> from <span className="text-blue-600 font-bold">{deletingTransaction.type === 'income' ? 'Daily Income' : 'Daily Expense'}</span> sheet?
              </p>
              
              <div className="text-[11px] bg-slate-50 border border-slate-150 p-2.5 rounded-lg text-slate-600 font-mono text-left space-y-0.5">
                <div><span className="text-slate-400">Descriptor:</span> {deletingTransaction.description}</div>
                <div><span className="text-slate-400">Amount:</span> {formatCurrency(deletingTransaction.amount)}</div>
              </div>
              
              <p className="text-[10px] text-red-500 mt-1 font-semibold leading-relaxed">
                This deletes the row completely from your Google Sheet. Subsequent line items shift up so formulas stay intact.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeletingTransaction(null)}
                className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-650 rounded-lg font-bold text-xs cursor-pointer transition"
              >
                Keep Row
              </button>
              <button
                type="button"
                disabled={deletingProgress}
                onClick={commitTransactionDelete}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-350 text-white rounded-lg font-bold text-xs cursor-pointer transition flex items-center justify-center gap-1"
              >
                {deletingProgress ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Row'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT BUDGET MODAL OVERLAY */}
      {editingBudgetCell && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-55">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xl max-w-sm w-full space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-blue-600" />
                Edit Category Budget
              </h4>
              <button
                type="button"
                onClick={() => setEditingBudgetCell(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Category</label>
                <input
                  type="text"
                  disabled
                  value={editingBudgetCell.category}
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2 font-semibold text-slate-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Current Budget Limit (Ksh)</label>
                <input
                  type="number"
                  placeholder="e.g. 5000"
                  value={editBudgetVal}
                  onChange={(e) => setEditBudgetVal(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono text-slate-700 font-bold focus:outline-hidden focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <p className="text-[10px] text-slate-400 leading-relaxed font-mono">
                Updates cell <span className="font-sans font-bold">F{editingBudgetCell.rowNumber}</span> of Yearly Summary sheet tab live.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingBudgetCell(null)}
                className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg font-bold text-xs cursor-pointer transition select-none"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={savingBudgetProgress}
                onClick={commitBudgetEdit}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-350 text-white rounded-lg font-bold text-xs cursor-pointer transition flex items-center justify-center gap-1 select-none"
              >
                {savingBudgetProgress ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Limit'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING ACTION BUTTON (FAB) FOR QUICK ENTRY LOGGING */}
      <button
        type="button"
        onClick={openQuickLogModal}
        className="fixed bottom-6 right-6 lg:bottom-8 lg:right-8 p-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-full shadow-2xl z-40 transition-all transform hover:scale-110 active:scale-95 flex items-center justify-center cursor-pointer duration-200 ring-4 ring-white dark:ring-slate-950 shadow-blue-500/20"
        title="Quick Account Entry"
        id="quick-log-fab"
      >
        <Plus className="w-6 h-6 stroke-[3px]" />
      </button>

      {/* QUICK LOG TRANSACTION MODAL OVERLAY */}
      {isQuickLogOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl max-w-md w-full space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-blue-600" />
                Quick Account Entry
              </h4>
              <button
                type="button"
                onClick={() => setIsQuickLogOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-4">
              {/* Segment Type Selector */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                  Flow Segment
                </label>
                <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-transparent dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setQuickType('expense')}
                    className={`py-1.5 text-xs text-center font-bold rounded-md transition cursor-pointer select-none ${
                      quickType === 'expense'
                        ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Expense Item
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickType('income')}
                    className={`py-1.5 text-xs text-center font-bold rounded-md transition cursor-pointer select-none ${
                      quickType === 'income'
                        ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Income Item
                  </button>
                </div>
              </div>

              {/* Date & Amount */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-550 dark:text-slate-400 mb-1 font-mono uppercase">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={quickDate}
                    onChange={(e) => setQuickDate(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg px-2.5 py-2 font-mono focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-550 dark:text-slate-400 mb-1 font-mono uppercase">
                    Amount (Ksh)
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="0.00"
                    value={quickAmount}
                    onChange={(e) => setQuickAmount(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg px-2.5 py-2 font-mono focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden font-bold"
                  />
                </div>
              </div>

              {/* Category/Source Select */}
              <div>
                <label className="block text-[10px] font-bold text-slate-550 dark:text-slate-400 mb-1 font-mono uppercase">
                  {quickType === 'income' ? 'Income Source' : 'Expense Category'}
                </label>
                <select
                  value={quickCategoryOrSource}
                  onChange={(e) => setQuickCategoryOrSource(e.target.value)}
                  className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden font-medium"
                >
                  {quickType === 'income'
                    ? INCOME_SOURCES.map((src) => (
                        <option key={src} value={src} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                          {src}
                        </option>
                      ))
                    : EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                          {cat}
                        </option>
                      ))}
                </select>
              </div>

              {/* Method & Descriptor */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-550 dark:text-slate-400 mb-1 font-mono uppercase">
                    {quickType === 'income' ? 'Access Method' : 'Payment Mode'}
                  </label>
                  <select
                    value={quickMethod}
                    onChange={(e) => setQuickMethod(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden font-medium"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-550 dark:text-slate-400 mb-1 font-mono uppercase">
                    Descriptor
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Snack / Bonus"
                    value={quickDescription}
                    onChange={(e) => setQuickDescription(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[10px] font-bold text-slate-550 dark:text-slate-400 mb-1 font-mono uppercase">
                  Notes / Details
                </label>
                <input
                  type="text"
                  placeholder="Optional details..."
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-hidden"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickLogOpen(false)}
                  className="flex-1 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-350 rounded-lg font-bold text-xs cursor-pointer transition select-none"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg font-bold text-xs cursor-pointer transition flex items-center justify-center gap-1 select-none"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Queue Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  </div>
);
}
