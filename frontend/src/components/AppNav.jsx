import { Link, useNavigate, useLocation } from 'react-router-dom';
import { TrendingUp, LayoutDashboard, LogOut, Sun, Moon, FileText, Sparkles, Calendar, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function AppNav({ subject }) {
  const { user, logout } = useAuth();
  const { dark, toggleDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItemClass = (pathName) => {
    const isActive = location.pathname === pathName;
    return `px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
      isActive
        ? 'bg-accent text-white shadow-sm'
        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
    }`;
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-6 py-3.5 transition-colors shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-4">
        {/* Brand Logo */}
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-xl bg-navy dark:bg-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <TrendingUp className="w-4 h-4 text-white dark:text-navy" />
          </div>
          <span className="font-extrabold text-lg text-navy dark:text-white tracking-tight">
            Exam<span className="text-accent">Insight</span>
          </span>
        </Link>

        {/* Subject Nav Pill Links */}
        {subject && (
          <div className="flex items-center gap-2.5 flex-wrap bg-slate-50 dark:bg-slate-900/60 p-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
            <Link to={`/priority-report?subject=${encodeURIComponent(subject)}`} className={navItemClass('/priority-report')}>
              <FileText className="w-3.5 h-3.5" />
              Priority Report
            </Link>
            <Link to={`/question-explorer?subject=${encodeURIComponent(subject)}`} className={navItemClass('/question-explorer')}>
              <HelpCircle className="w-3.5 h-3.5" />
              Repeated Questions
            </Link>
            <Link to={`/predicted-paper?subject=${encodeURIComponent(subject)}`} className={navItemClass('/predicted-paper')}>
              <Sparkles className="w-3.5 h-3.5" />
              Predicted Paper
            </Link>
            <Link to={`/study-planner?subject=${encodeURIComponent(subject)}`} className={navItemClass('/study-planner')}>
              <Calendar className="w-3.5 h-3.5" />
              Study Planner
            </Link>
          </div>
        )}

        {/* Right Auth / Theme controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleDark}
            className="p-2 rounded-xl text-slate-500 hover:text-navy dark:hover:text-white bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            title="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {user ? (
            <>
              <Link to="/dashboard">
                <Button variant="outline" size="sm" className="font-semibold text-xs rounded-xl">
                  <LayoutDashboard className="w-3.5 h-3.5 mr-1.5 text-accent" />
                  Dashboard
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="text-slate-500 hover:text-red-600 text-xs rounded-xl">
                <LogOut className="w-3.5 h-3.5 mr-1.5" />
                Log Out
              </Button>
            </>
          ) : (
            <Link to="/login">
              <Button size="sm" className="bg-navy dark:bg-white text-white dark:text-navy text-xs font-semibold rounded-xl">
                Log In
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default AppNav;
