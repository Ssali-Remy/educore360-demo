import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const demoLogins = [
  { label: 'IT Manager', email: 'it@educore360.demo', password: 'ITManager2025', color: 'bg-purple-500' },
  { label: 'Director', email: 'director@educore360.demo', password: 'Director2025', color: 'bg-blue-500' },
  { label: 'Bursar', email: 'finance@educore360.demo', password: 'Finance2025', color: 'bg-emerald-500' },
  { label: 'Teacher', email: 'teacher@educore360.demo', password: 'Teacher2025', color: 'bg-amber-500' },
  { label: 'Parent', email: 'parent@educore360.demo', password: 'Parent2025', color: 'bg-orange-500' },
  { label: 'Student', email: 'student@educore360.demo', password: 'Student2025', color: 'bg-rose-500' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!email || !password) { setError('Please enter email and password'); return; }
    setLoading(true); setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally { setLoading(false); }
  };

  const quickLogin = async (demo) => {
    setEmail(demo.email); setPassword(demo.password);
    setLoading(true); setError('');
    try {
      await login(demo.email, demo.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/30">
              <GraduationCap className="w-9 h-9 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white">EduCore360</h1>
            <p className="text-slate-400 mt-1">Kampala Junior Academy — School Management System</p>
          </div>

          {/* Form */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-7">
            <h2 className="text-white font-semibold text-lg mb-5">Sign in to your account</h2>
            {error && <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm rounded-xl px-4 py-3 mb-4">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm text-slate-300 block mb-1.5">Email address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                  placeholder="your@email.com" />
              </div>
              <div>
                <label className="text-sm text-slate-300 block mb-1.5">Password</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm pr-12"
                    placeholder="••••••••••" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-slate-400 hover:text-white transition-colors">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-xl transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2 mt-2">
                {loading ? <><Loader2 className="animate-spin" size={18} /> Signing in...</> : 'Sign In'}
              </button>
            </form>
          </div>

          {/* Demo logins */}
          <div className="mt-6">
            <p className="text-slate-500 text-xs text-center mb-3 uppercase tracking-wider">Quick Demo Login</p>
            <div className="grid grid-cols-3 gap-2">
              {demoLogins.map((d) => (
                <button key={d.email} onClick={() => quickLogin(d)} disabled={loading}
                  className={`${d.color} hover:opacity-90 text-white text-xs font-medium py-2.5 px-3 rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-50`}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-slate-600 text-xs mt-6">
            Demo system — Kampala Junior Academy © 2025
          </p>
        </motion.div>
      </div>
    </div>
  );
}
