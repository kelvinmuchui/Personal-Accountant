export type IncomeSource =
  | 'Salary/Wages'
  | 'Freelance'
  | 'Business'
  | 'Investments'
  | 'Rental Income'
  | 'Gifts'
  | 'Refunds'
  | 'Other Income';

export type ExpenseCategory =
  | 'Food & Dining'
  | 'Transportation'
  | 'Housing'
  | 'Utilities'
  | 'Entertainment'
  | 'Shopping'
  | 'Healthcare'
  | 'Education'
  | 'Personal Care'
  | 'Others';

export interface Transaction {
  id: string; // can be sheetName-rowNumber
  rowNumber: number; // 1-indexed spreadsheet row number
  date: string; // YYYY-MM-DD or MM/DD/YYYY
  type: 'income' | 'expense';
  categoryOrSource: string; // source for income, category for expense
  description: string;
  amount: number; // raw numeric float value, parsed from Ksh symbols
  method: string; // payment/income method
  notes: string;
}

export interface CashFlowMonth {
  month: string;
  income: number;
  expense: number;
  netSavings: number;
  cumulativeSavings: number;
  savingsRate: number; // percentage float, e.g. 12.5 for 12.5%
}

export interface BudgetItem {
  category: ExpenseCategory;
  budget: number;
  actual: number;
  variance: number;
  percentage: number;
  rowNumber?: number;
}
