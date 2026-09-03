import { useNavigate } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import AuthForm from '../components/AuthForm';

function Login() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white dark:bg-navy flex flex-col items-center justify-center px-6 transition-colors">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 rounded-lg bg-navy dark:bg-white flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-white dark:text-navy" />
        </div>
        <span className="text-lg font-bold text-navy dark:text-white">
          Exam<span className="text-accent">Insight</span>
        </span>
      </div>
      <AuthForm onClose={() => navigate('/dashboard')} />
    </div>
  );
}

export default Login;