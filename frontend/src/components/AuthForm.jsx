import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';

function AuthForm({ onClose }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') await login(username, password);
      else await register(username, email, password);
      onClose();
    } catch (err) {
      const msg = err.response?.data?.detail
        || err.response?.data?.username?.[0]
        || err.response?.data?.password?.[0]
        || 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-navy dark:text-white placeholder:text-slate-400";

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-6 w-full max-w-sm shadow-lg">
      <h4 className="text-lg font-bold text-navy dark:text-white mb-4">
        {mode === 'login' ? 'Log In' : 'Create Account'}
      </h4>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-navy dark:text-white mb-1 block">Username</label>
          <input className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>

        {mode === 'register' && (
          <div>
            <label className="text-sm font-medium text-navy dark:text-white mb-1 block">Email (optional)</label>
            <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        )}

        <div>
          <label className="text-sm font-medium text-navy dark:text-white mb-1 block">Password</label>
          <input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>

        {error && <p className="text-sm text-accent">{error}</p>}

        <Button type="submit" className="w-full bg-accent hover:bg-red-700 text-white" disabled={loading}>
          {loading ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Sign Up'}
        </Button>

        <button
          type="button"
          className="w-full text-sm text-slate-500 hover:text-navy dark:hover:text-white transition"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
        </button>
      </form>
    </div>
  );
}

export default AuthForm;
