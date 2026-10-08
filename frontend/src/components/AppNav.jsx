import { Link, useNavigate, useLocation } from 'react-router-dom';
import { TrendingUp, LayoutDashboard, LogOut, FileText, Sparkles, Calendar, HelpCircle, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function AppNav({ subject }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItemClass = (pathName) => {
    const isActive = location.pathname === pathName;
    return isActive
      ? 'px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all'
      : 'px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all text-slate-400 hover:text-white';
  };

  const navItemStyle = (pathName) => {
    const isActive = location.pathname === pathName;
    return isActive
      ? { background: 'rgba(225,29,72,0.18)', color: '#fb7185', border: '1px solid rgba(225,29,72,0.3)' }
      : { border: '1px solid transparent' };
  };

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 px-6 py-3"
      style={{
        background: 'rgba(10, 15, 30, 0.8)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
      }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
        {/* Brand */}
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2 group shrink-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center transition-all group-hover:scale-105"
            style={{ background: 'linear-gradient(135deg, #e11d48, #7c3aed)', boxShadow: '0 4px 12px rgba(225,29,72,0.3)' }}
          >
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-lg text-white tracking-tight">
            Exam<span style={{ color: '#fb7185' }}>Insight</span>
          </span>
        </Link>

        {/* Subject nav pills */}
        {subject && (
          <div
            className="flex items-center gap-1 flex-wrap p-1 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <Link
              to={`/priority-report?subject=${encodeURIComponent(subject)}`}
              className={navItemClass('/priority-report')}
              style={navItemStyle('/priority-report')}
            >
              <FileText className="w-3.5 h-3.5" />
              Priority
            </Link>
            <Link
              to={`/question-explorer?subject=${encodeURIComponent(subject)}`}
              className={navItemClass('/question-explorer')}
              style={navItemStyle('/question-explorer')}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Repeated Questions
            </Link>
            <Link
              to={`/predicted-paper?subject=${encodeURIComponent(subject)}`}
              className={navItemClass('/predicted-paper')}
              style={navItemStyle('/predicted-paper')}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Predicted Paper
            </Link>
            {user && (
              <Link
                to={`/study-planner?subject=${encodeURIComponent(subject)}`}
                className={navItemClass('/study-planner')}
                style={navItemStyle('/study-planner')}
              >
                <Calendar className="w-3.5 h-3.5" />
                Study Planner
              </Link>
            )}
          </div>
        )}

        {/* Right side */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/upload"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all text-slate-400 hover:text-white"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            Upload
          </Link>

          {user ? (
            <>
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all text-slate-300 hover:text-white"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-violet-400" />
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-rose-400 transition-all"
                style={{ border: '1px solid transparent' }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-all"
              style={{
                background: 'linear-gradient(135deg, #e11d48, #be123c)',
                boxShadow: '0 2px 12px rgba(225,29,72,0.25)',
              }}
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default AppNav;
