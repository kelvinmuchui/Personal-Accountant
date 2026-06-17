import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini safely on demand
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured in Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// API endpoint for Gemini-powered financial insights
app.post('/api/insights', async (req, res) => {
  try {
    const { summaryData } = req.body;
    if (!summaryData) {
      return res.status(400).json({ error: 'No financial summary data provided' });
    }

    const ai = getGeminiClient();
    const prompt = `Here is a summary of the user's personal financial tracker data:
${JSON.stringify(summaryData, null, 2)}

Provide exactly 3 custom, highly professional, tailored, and actionable savings & budgeting insights in markdown format. 
Focus directly on the specific numbers and ratios (e.g. if Transportation is very high, address it constructively). 
Keep each recommendation extremely concise (under 50 words), positive, direct, and elite in tone. 
Return ONLY the 3 bulleted recommendations.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "You are an elite, highly credentialed personal finance coach and certified wealth strategist. Your tone is warm, authoritative, analytical, and supportive of the user's financial independence path. Focus strictly on numeric patterns.",
      },
    });

    res.json({ insights: response.text || 'No insights generated.' });
  } catch (error: any) {
    console.error('Gemini Insights error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate financial insights' });
  }
});

// API endpoint for Gemini-powered Monthly Summary Report
app.post('/api/monthly-summary', async (req, res) => {
  try {
    const { month, cashFlow, transactions } = req.body;
    if (!month) {
      return res.status(400).json({ error: 'No month specified' });
    }

    const ai = getGeminiClient();
    const prompt = `You are an elite, personal finance executive coach. Generate an executive Monthly Financial Summary Report for the month of: ${month}.

Here is the monthly cash flow data from the Google Sheet:
${JSON.stringify(cashFlow || {}, null, 2)}

Here are the detailed transactions logged for this month:
${JSON.stringify(transactions || [], null, 2)}

Provide a beautifully formatted Markdown financial report inside a card layout. Do not include any HTML wraps or outer system telemetry.
The report MUST contain:
1. 📈 **Executive Overview**: A neat analysis of the cash flow (Total Income, Total Expense, Net Savings, and Savings Rate) for ${month} with a direct personal word on how these numbers look.
2. 💸 **Top Expenses & Income Sources**: Highlight where most of the money came from and went to in ${month}.
3. 🎯 **Specific Recommendations**: Provide exactly 3 highly actionable, concrete tips to keep the budget on track, based strictly on the provided transaction numbers or category limits.
4. 🚀 **Wealth Outlook**: A supportive, motivating closing statement for the next month.

Keep the presentation extremely elegant, clear, readable, and professional. Return ONLY the report in standard markdown format.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "You are a professional wealth manager and private client financial strategist. Your tone is warm, precise, highly analytical, objective, and uplifting. Avoid generic platitudes; focus on specific ratios, numbers, and categories.",
      },
    });

    res.json({ summary: response.text || 'No summary generated.' });
  } catch (error: any) {
    console.error('Gemini Monthly Summary error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate monthly summary report' });
  }
});

// App environment and routing setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
