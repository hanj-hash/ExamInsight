import 'bootstrap/dist/css/bootstrap.min.css';
import UploadPaper from './components/UploadPaper';

function App() {
  return (
    <div className="App">
      <nav className="navbar navbar-dark bg-dark px-4">
        <span className="navbar-brand mb-0 h1">ExamInsight</span>
      </nav>
      <UploadPaper />
    </div>
  );
}

export default App;