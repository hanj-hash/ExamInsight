import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Splash from './components/Splash';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import PriorityReport from './pages/PriorityReport';
import PredictedPaper from './pages/PredictedPaper';
import QuestionExplorer from './pages/QuestionExplorer';
import StudyPlanner from './pages/StudyPlanner';

function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <ThemeProvider>
      <AuthProvider>
        {showSplash && <Splash onFinish={() => setShowSplash(false)} />}
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/priority-report" element={<PriorityReport />} />
            <Route path="/predicted-paper" element={<PredictedPaper />} />
            <Route path="/question-explorer" element={<QuestionExplorer />} />
            <Route path="/study-planner" element={<StudyPlanner />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;