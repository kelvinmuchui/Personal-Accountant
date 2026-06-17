/**
 * Google Sheets Template Creation Helper
 * Dynamically provisions a fully compatible Personal Finance spreadsheet in the user's Google Drive.
 */

const EXPENSE_CATEGORIES = [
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

interface SpreadsheetResponse {
  spreadsheetId: string;
  spreadsheetUrl: string;
}

/**
 * Creates and dynamically pre-populates a personal finance spreadsheet in the user's Google Drive
 * @param accessToken The Google Workspace OAuth access token
 * @returns The newly created spreadsheet ID
 */
export async function createFinanceSpreadsheet(accessToken: string): Promise<string> {
  const currentYear = new Date().getFullYear();
  const isLeap = (currentYear % 4 === 0 && currentYear % 100 !== 0) || (currentYear % 400 === 0);
  const febDays = isLeap ? 29 : 28;

  // 1. Establish Spreadsheet Meta and sheets
  const createPayload = {
    properties: {
      title: `Personal Finance Tracker (${currentYear})`
    },
    sheets: [
      { properties: { title: 'Daily Income' } },
      { properties: { title: 'Daily Expense' } },
      { properties: { title: 'Cash Flow' } },
      { properties: { title: 'Yearly Summary' } }
    ]
  };

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(createPayload)
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Failed to create spreadsheet: ${createRes.status} - ${errText}`);
  }

  const spreadsheet: SpreadsheetResponse = await createRes.json();
  const spreadsheetId = spreadsheet.spreadsheetId;

  // Prepare Cash Flow Monthly formulas
  const months = [
    { name: 'January', start: '01/01', end: '01/31' },
    { name: 'February', start: '02/01', end: `02/${febDays}` },
    { name: 'March', start: '03/01', end: '03/31' },
    { name: 'April', start: '04/01', end: '04/30' },
    { name: 'May', start: '05/01', end: '05/31' },
    { name: 'June', start: '06/01', end: '06/30' },
    { name: 'July', start: '07/01', end: '07/31' },
    { name: 'August', start: '08/01', end: '08/31' },
    { name: 'September', start: '09/01', end: '09/30' },
    { name: 'October', start: '10/01', end: '10/31' },
    { name: 'November', start: '11/01', end: '11/30' },
    { name: 'December', start: '12/01', end: '12/31' }
  ];

  const cashFlowRows: any[][] = [
    ['', 'MONTHLY CASH FLOW MONITOR', '', '', '', '', ''],
    ['', 'Month', 'Income', 'Expense', 'Net Savings', 'Cumulative Savings', 'Savings Rate']
  ];

  months.forEach((m, idx) => {
    const rowNum = idx + 3; // rows are 1-indexed, headers take rows 1 and 2
    const incFormula = `=SUMIFS('Daily Income'!$E$2:$E$1000, 'Daily Income'!$B$2:$B$1000, ">=${m.start}/${currentYear}", 'Daily Income'!$B$2:$B$1000, "<=${m.end}/${currentYear}")`;
    const expFormula = `=SUMIFS('Daily Expense'!$E$2:$E$1000, 'Daily Expense'!$B$2:$B$1000, ">=${m.start}/${currentYear}", 'Daily Expense'!$B$2:$B$1000, "<=${m.end}/${currentYear}")`;
    const netFormula = `=C${rowNum}-D${rowNum}`;
    const cumFormula = rowNum === 3 ? `=E3` : `=F${rowNum - 1}+E${rowNum}`;
    const rateFormula = `=IF(C${rowNum}>0, E${rowNum}/C${rowNum}, 0)`;

    cashFlowRows.push([
      '',
      m.name,
      incFormula,
      expFormula,
      netFormula,
      cumFormula,
      rateFormula
    ]);
  });

  // Default Monthly Expense Budgets to pre-propulate standard envelopes
  const budgetDefaults: { [category: string]: number } = {
    'Food & Dining': 15000,
    'Transportation': 8000,
    'Housing': 35000,
    'Utilities': 10000,
    'Entertainment': 5000,
    'Shopping': 12000,
    'Healthcare': 10000,
    'Education': 20000,
    'Personal Care': 5000,
    'Others': 5000
  };

  const yearlySummaryRows: any[][] = [
    ['', 'Category', 'Q1 Budget', 'Q2 Budget', 'Actual', 'Budget', 'Variance', 'Percentage']
  ];

  EXPENSE_CATEGORIES.forEach((cat, idx) => {
    const rowNum = idx + 2; // Row 1 is headers, Row 2 is start of categories
    const actualFormula = `=SUMIFS('Daily Expense'!$E$2:$E$1000, 'Daily Expense'!$C$2:$C$1000, "${cat}")`;
    const budgetVal = budgetDefaults[cat] || 5000;
    const varFormula = `=F${rowNum}-E${rowNum}`;
    const pctFormula = `=IF(F${rowNum}>0, E${rowNum}/F${rowNum}, 0)`;

    yearlySummaryRows.push([
      '',
      cat,
      '0',
      '0',
      actualFormula,
      budgetVal.toString(),
      varFormula,
      pctFormula
    ]);
  });

  const batchPayload = {
    valueInputOption: 'USER_ENTERED',
    data: [
      {
        range: 'Daily Income!A1:G2',
        values: [
          ['', 'Date', 'Source', 'Description', 'Amount', 'Method', 'Notes'],
          ['', '', 'TOTAL', 'TOTAL', '=SUM(E2:E2)', '', '']
        ]
      },
      {
        range: 'Daily Expense!A1:G2',
        values: [
          ['', 'Date', 'Category', 'Description', 'Amount', 'Method', 'Notes'],
          ['', '', 'TOTAL', 'TOTAL', '=SUM(E2:E2)', '', '']
        ]
      },
      {
        range: 'Cash Flow!A1:G14',
        values: cashFlowRows
      },
      {
        range: `Yearly Summary!A1:H${yearlySummaryRows.length}`,
        values: yearlySummaryRows
      }
    ]
  };

  // Populate spreadsheets with headers, metrics, and defaults
  const populateRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(batchPayload)
  });

  if (!populateRes.ok) {
    const errText = await populateRes.text();
    throw new Error(`Failed to initialize spreadsheet structure: ${populateRes.status} - ${errText}`);
  }

  return spreadsheetId;
}
