import { Link, useNavigate } from 'react-router-dom';
import { TrendingUp, LayoutDashboard, LogOut, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function AppNav({ subject }) {
  const { user, logout } = useAuth();
  const { dark, toggleDark } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="flex items-center justify-between px-8 py-4 border-b border-slate-100 dark:border-slate-800 flex-wrap gap-3">
      <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-navy dark:bg-white flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-white dark:text-navy" />
        </div>
        <span className="font-bold text-navy dark:text-white">
          Exam<span className="text-accent">Insight</span>
        </span>
      </Link>

      {subject && (
        <div className="flex items-center gap-2 flex-wrap">
          <Link to={`/priority-report?subject=${encodeURIComponent(subject)}`}>
            <Button variant="outline" size="sm">Priority Report</Button>
          </Link>
          <Link to={`/question-explorer?subject=${encodeURIComponent(subject)}`}>
            <Button variant="outline" size="sm">Repeated Questions</Button>
          </Link>
          <Link to={`/predicted-paper?subject=${encodeURIComponent(subject)}`}>
            <Button variant="outline" size="sm">Predicted Paper</Button>
          </Link>
          <Link to={`/study-planner?subject=${encodeURIComponent(subject)}`}>
            <Button variant="outline" size="sm">Study Planner</Button>
          </Link>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button onClick={toggleDark} className="text-slate-500 hover:text-navy dark:hover:text-white transition">
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        {user ? (
          <>
            <Link to="/dashboard">
              <Button variant="outline" size="sm"><LayoutDashboard className="w-3.5 h-3.5 mr-1.5" />Dashboard</Button>
            </Link>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-3.5 h-3.5 mr-1.5" />Log Out
            </Button>
          </>
        ) : (
          <Link to="/login">
            <Button variant="outline" size="sm">Log In</Button>
          </Link>
        )}
      </div>
    </nav>
  );
}

export default AppNav;
