import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { initAuth, googleSignIn } from './firebase';
import Dashboard from './components/Dashboard';
import { FileSpreadsheet, Lock, AlertCircle, ArrowRight, Settings } from 'lucide-react';

const DEFAULT_SPREADSHEET_ID = '1bD1KBmmfDx6hIi_ab2k5lvR4JyR2XWfV';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Spreadsheet configuration state
  const [spreadsheetId, setSpreadsheetId] = useState(() => {
    return localStorage.getItem('finance_spreadsheet_id') || DEFAULT_SPREADSHEET_ID;
  });
  const [tempSpreadsheetId, setTempSpreadsheetId] = useState(spreadsheetId);
  const [showConfig, setShowConfig] = useState(false);

  // Load and listen to the Auth status
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErr(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch (e: any) {
      console.error(e);
      setErr(e.message || 'Authentication with Google Sheets failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const saveSpreadsheetId = () => {
    const cleaned = tempSpreadsheetId.trim();
    if (!cleaned) {
      alert('Spreadsheet ID cannot be empty.');
      return;
    }
    setSpreadsheetId(cleaned);
    localStorage.setItem('finance_spreadsheet_id', cleaned);
    setShowConfig(false);
  };

  // If authenticated and token is active, show the master visual cockpit
  if (!needsAuth && user && token) {
    return (
      <Dashboard
        user={user}
        accessToken={token}
        spreadsheetId={spreadsheetId}
        onUpdateSpreadsheetId={(id) => {
          setSpreadsheetId(id);
          setTempSpreadsheetId(id);
          localStorage.setItem('finance_spreadsheet_id', id);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      {/* Visual Navigation Header */}
      <header className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 flex justify-between items-center border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-blue-600 rounded-lg text-white">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <span className="font-bold text-sm tracking-wider uppercase text-slate-800">
            My Accountant
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-blue-750 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full font-mono font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
          Workspace OAuth Activated
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-4xl w-full mx-auto px-4 py-12 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
          
          {/* Brand/Product copy */}
          <div className="md:col-span-7 space-y-6 text-center md:text-left">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              A Professional Cockpit <br className="hidden sm:inline" />
              For Your Financial Logs.
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed max-w-lg mx-auto md:mx-0 font-medium">
              Synchronize your daily income and expense trackers live. Visualize cash flow, track category budget metrics, and log new details directly back to spreadsheets with zero friction.
            </p>

            <ul className="space-y-3.5 text-xs text-slate-600 font-semibold max-w-sm mx-auto md:mx-0 text-left">
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-blue-600 shrink-0 font-mono text-[10px] border border-slate-200">1</div>
                <span>Analyzes complex formulas and rollups on the fly.</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-blue-600 shrink-0 font-mono text-[10px] border border-slate-200">2</div>
                <span>Secured through standard sandboxed OAuth tokens.</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-blue-600 shrink-0 font-mono text-[10px] border border-slate-200">3</div>
                <span>Automatic rows shifting preserve totals and formulas.</span>
              </li>
            </ul>
          </div>

          {/* Authentication portal Card */}
          <div className="md:col-span-5">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xl space-y-6">
              <div className="space-y-1">
                <h3 className="font-bold text-lg text-slate-900">Connect credentials</h3>
                <p className="text-xs text-slate-500">Access data safely via secure Google sign-in</p>
              </div>

              {err && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex gap-2 items-start animate-shake">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{err}</span>
                </div>
              )}

              {/* Login Buttons */}
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={isLoggingIn}
                  className="w-full flex items-center justify-center gap-3 py-3 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-900 rounded-xl text-sm font-semibold border border-slate-200 transition cursor-pointer shadow-sm hover:translate-y-[-1px] active:translate-y-[0px]"
                >
                  {/* Standard Material Google Button SVG Icon */}
                  <svg className="w-5 h-5" version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                  <span>{isLoggingIn ? 'Establishing context...' : 'Sign in with Google'}</span>
                </button>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                  <span className="flex items-center gap-1 font-mono">
                    <Lock className="w-3.5 h-3.5" /> Direct Sheet Pipeline
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowConfig(!showConfig)}
                    className="text-slate-500 hover:text-slate-800 transition flex items-center gap-1 cursor-pointer font-semibold"
                  >
                    <Settings className="w-3.5 h-3.5" /> Customize Sheet ID
                  </button>
                </div>
              </div>

              {/* Sheet ID configurations drawer */}
              {showConfig && (
                <div className="space-y-3 pt-3 border-t border-slate-200 animate-in slide-in-from-top-3 duration-150">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase font-mono tracking-wider">
                    Target Spreadsheet Identifier
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter spreadsheet ID..."
                      value={tempSpreadsheetId}
                      onChange={(e) => setTempSpreadsheetId(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={saveSpreadsheetId}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-xs font-semibold rounded-lg text-white transition cursor-pointer shadow-sm"
                    >
                      Save
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal font-medium">
                    Currently linked to the financial model shared in the prompt context. Change this to load any distinct compatible sheet layout.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto px-4 py-6 border-t border-slate-200 text-center text-xs text-slate-400 font-mono tracking-wide uppercase">
        Engineered with Workspace Sheets integration • All Rights Reserved 2026
      </footer>
    </div>
  );
}
