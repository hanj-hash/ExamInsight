import { useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import UploadPaper from './components/UploadPaper';
import PriorityReport from './components/PriorityReport';

function App() {
  const [activeTab, setActiveTab] = useState('upload');

  return (
    <div className="App">
      <nav className="navbar navbar-dark bg-dark px-4">
        <span className="navbar-brand mb-0 h1">ExamInsight</span>
      </nav>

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

export default App;