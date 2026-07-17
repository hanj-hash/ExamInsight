import { useState } from 'react';
import { uploadPaper, extractQuestions } from '../services/api';

function UploadPaper() {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState([]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setQuestions([]);

    if (!file || !title || !subject || !year) {
      setError('Please fill in all fields and select a file.');
      return;
    }

    setLoading(true);

    try {
      // Step 1: Upload the paper
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('subject', subject);
      formData.append('year', year);

      const uploadResponse = await uploadPaper(formData);
      const paperId = uploadResponse.data.id;

      // Step 2: Trigger extraction on the uploaded paper
      const extractResponse = await extractQuestions(paperId);
      setQuestions(extractResponse.data.questions);

    } catch (err) {
      console.error(err);
      setError('Something went wrong. Check the console for details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-4">
      <h2>Upload Question Paper</h2>

      <form onSubmit={handleSubmit} className="mb-4">
        <div className="mb-3">
          <label className="form-label">Title</label>
          <input
            type="text"
            className="form-control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Digital Logic - May 2023"
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Subject</label>
          <input
            type="text"
            className="form-control"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Digital Logic and Computer Organisation"
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Year</label>
          <input
            type="number"
            className="form-control"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="e.g. 2023"
          />
        </div>

        <div className="mb-3">
          <label className="form-label">PDF File</label>
          <input
            type="file"
            className="form-control"
            accept="application/pdf"
            onChange={handleFileChange}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Processing...' : 'Upload & Extract'}
        </button>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}

      {questions.length > 0 && (
        <div>
          <h4>{questions.length} Questions Extracted</h4>
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Q.No</th>
                <th>Part</th>
                <th>Option</th>
                <th>Marks</th>
                <th>Question Text</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((q) => (
                <tr key={q.id}>
                  <td>{q.question_number}</td>
                  <td>{q.part}</td>
                  <td>{q.option || '-'}</td>
                  <td>{q.marks}</td>
                  <td>{q.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default UploadPaper;