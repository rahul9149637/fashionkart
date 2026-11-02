import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';

export function AdminLoginPage() {
  const { login, authUser } = useFashionKart();
  const navigate = useNavigate();
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (authUser && (authUser.role === 'ADMIN' || authUser.role === 'MERCHANT')) {
      navigate('/admin', { replace: true });
    }
  }, [authUser, navigate]);

  if (authUser && (authUser.role === 'ADMIN' || authUser.role === 'MERCHANT')) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    const result = await login(identity, password);
    setLoading(false);
    if (result.success) {
      navigate('/admin', { replace: true });
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-indigo-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center font-extrabold text-white text-xl mx-auto mb-3 shadow-lg shadow-blue-900/50">FK</div>
          <h1 className="text-2xl font-extrabold text-white">Admin Sign In</h1>
          <p className="text-slate-400 text-sm mt-1">FashionKart Admin Console</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Email / Phone</label>
            <input
              value={identity}
              onChange={e => setIdentity(e.target.value)}
              placeholder="Email or phone number"
              required
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 pr-11 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-rose-900/40 border border-rose-700/50 rounded-xl px-4 py-2.5 text-sm text-rose-300 font-medium">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-sm rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? 'Signing in…' : <><ShieldCheck className="w-4 h-4" /> Sign In to Admin</>}
          </button>

          <div className="text-center text-xs text-slate-500">
            Use the admin credentials configured on the server.
          </div>
        </form>

        <div className="text-center mt-4">
          <Link to="/" className="text-sm text-slate-400 hover:text-white transition-colors">← Back to Storefront</Link>
        </div>
      </div>
    </div>
  );
}
