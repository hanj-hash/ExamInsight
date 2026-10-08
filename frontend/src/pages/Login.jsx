import { useNavigate, Link } from 'react-router-dom';
import { TrendingUp, ArrowLeft } from 'lucide-react';
import AuthForm from '../components/AuthForm';

function Login() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-red-100/40 via-slate-50 to-slate-100 dark:from-slate-900 dark:via-navy dark:to-slate-950 flex flex-col items-center justify-center p-6 relative transition-colors">
      {/* Top back button */}
      <div className="absolute top-6 left-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-navy dark:hover:text-white px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shadow-sm backdrop-blur-md transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </div>

      {/* Brand Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-2xl bg-navy dark:bg-white flex items-center justify-center shadow-lg group hover:scale-105 transition-transform">
          <TrendingUp className="w-5 h-5 text-white dark:text-navy" />
        </div>
        <span className="text-2xl font-black text-navy dark:text-white tracking-tight">
          Exam<span className="text-accent">Insight</span>
        </span>
      </div>

      {/* Auth Card */}
      <AuthForm onClose={() => navigate('/dashboard')} />
    </div>
  );
}

export default Login;