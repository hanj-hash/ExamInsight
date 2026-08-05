import { useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import UploadPaper from './components/UploadPaper';
import PriorityReport from './components/PriorityReport';
import AuthForm from './components/AuthForm';

function AppContent() {
  const [activeTab, setActiveTab] = useState('upload');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { user, logout, loading } = useAuth();

  return (
    <div className="App">
      <nav className="navbar navbar-dark bg-dark px-4 d-flex justify-content-between">
        <span className="navbar-brand mb-0 h1">ExamInsight</span>

        <div>
          {loading ? null : user ? (
            <span className="text-white">
              Logged in as <strong>{user.username}</strong>{' '}
              <button className="btn btn-sm btn-outline-light ms-2" onClick={logout}>
                Log Out
              </button>
            </span>
          ) : (
            <button className="btn btn-sm btn-outline-light" onClick={() => setShowAuthModal(true)}>
              Log In / Sign Up
            </button>
          )}
        </div>
      </nav>

      {showAuthModal && !user && (
        <div className="d-flex justify-content-center mt-4">
          <div style={{ position: 'relative' }}>
            <button
              className="btn-close position-absolute"
              style={{ top: '10px', right: '10px' }}
              onClick={() => setShowAuthModal(false)}
            ></button>
            <AuthForm onClose={() => setShowAuthModal(false)} />
          </div>
        </div>
      )}

      <div className="container mt-3">
        <ul className="nav nav-tabs">
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'upload' ? 'active' : ''}`}
              onClick={() => setActiveTab('upload')}
            >
              Upload Paper
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'priority' ? 'active' : ''}`}
              onClick={() => setActiveTab('priority')}
            >
              Priority Report
            </button>
          </li>
        </ul>
      </div>

      {activeTab === 'upload' && <UploadPaper />}
      {activeTab === 'priority' && <PriorityReport />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;