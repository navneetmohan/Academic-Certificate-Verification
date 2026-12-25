import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Mail, KeyRound, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { authService } from '../services/api';

const DEMO_MODE = import.meta.env.VITE_ENABLE_DEMO_MODE === 'true';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await authService.login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Invalid email or password. Please verify your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail('admin@university.edu');
    setPassword('adminpassword123');
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full enterprise-card p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 rounded-xl bg-[#14213D] text-white mb-1">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">
            Institution Admin Sign In
          </h1>
          <p className="text-xs text-slate-500">
            Authorized registrar access for credential issuance and revocation
          </p>
        </div>

        {DEMO_MODE && (
          <div className="p-3.5 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-brand-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                Local Development Account
              </span>
              <p className="text-[11px] text-brand-700">Metropolitan State University</p>
            </div>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-white text-brand-700 border border-brand-300 hover:bg-brand-100 transition-colors"
            >
              Fill Demo
            </button>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              Institution Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@university.edu"
              className="enterprise-input"
              autoComplete="email"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-slate-400" />
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="enterprise-input"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? (
              'Signing in...'
            ) : (
              <>
                Sign In to Dashboard
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-2 text-center border-t border-slate-100">
          <Link to="/verify" className="text-xs text-slate-500 hover:text-brand-600 font-medium">
            Looking to verify a certificate? Go to Public Verification Portal →
          </Link>
        </div>
      </div>
    </div>
  );
}
