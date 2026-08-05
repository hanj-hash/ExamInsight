import { useState } from 'react';
import { getPriorityReport, saveReport, createNote, getNotes } from '../services/api';
import { useAuth } from '../context/AuthContext';

function PriorityReport() {
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [expandedCluster, setExpandedCluster] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [notes, setNotes] = useState({});
  const [noteDrafts, setNoteDrafts] = useState({});

  const { user } = useAuth();

  const handleFetchReport = async () => {
    setError('');
    setLoading(true);
    setReport(null);
    setSaveStatus('');

    try {
      const response = await getPriorityReport(subject);
      setReport(response.data);

      if (user) {
        const notesRes = await getNotes(subject);
        const notesMap = {};
        notesRes.data.forEach((n) => {
          notesMap[n.topic_name] = n;
        });
        setNotes(notesMap);
      }
    } catch (err) {
      console.error(err);
      setError('Something went wrong fetching the report.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReport = async () => {
    if (!report) return;
    setSaveStatus('Saving...');
    try {
      await saveReport(subject, 'priority', report);
      setSaveStatus('Saved!');
      setTimeout(() => setSaveStatus(''), 2000);
    } catch (err) {
      console.error(err);
      setSaveStatus('Failed to save.');
    }
  };

  const handleSaveNote = async (topicName) => {
    const text = noteDrafts[topicName] || '';
    if (!text.trim()) return;

    try {
      const res = await createNote(subject, topicName, text);
      setNotes((prev) => ({ ...prev, [topicName]: res.data }));
      setNoteDrafts((prev) => ({ ...prev, [topicName]: '' }));
    } catch (err) {
      console.error(err);
    }
  };

  const toggleCluster = (clusterId) => {
    setExpandedCluster(expandedCluster === clusterId ? null : clusterId);
  };

  const getBadgeClass = (label) => {
    if (label === 'High') return 'bg-danger';
    if (label === 'Medium') return 'bg-warning text-dark';
    return 'bg-secondary';
  };

  return (
    <div className="container mt-4">
      <h2>Priority Study Report</h2>
      <p className="text-muted">
        Shows which topics appear most frequently across past papers for a subject.
      </p>

      <div className="input-group mb-4" style={{ maxWidth: '500px' }}>
        <input
          type="text"
          className="form-control"
          placeholder="e.g. Digital Logic"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
        <button className="btn btn-primary" onClick={handleFetchReport} disabled={loading}>
          {loading ? 'Loading...' : 'Get Report'}
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {report && (
        <div>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <p className="mb-0">
              <strong>{report.total_questions}</strong> questions analyzed across{' '}
              <strong>{report.num_topics}</strong> topics
              {report.subject_filter && (
                <span> for <strong>{report.subject_filter}</strong></span>
              )}
            </p>

            {user ? (
              <button className="btn btn-outline-success btn-sm" onClick={handleSaveReport}>
                {saveStatus || 'Save This Report'}
              </button>
            ) : (
              <span className="text-muted small">Log in to save reports & notes</span>
            )}
          </div>

          {report.priority_ranked_topics.map((topic) => (
            <div key={topic.cluster_id} className="card mb-2">
              <div
                className="card-header d-flex justify-content-between align-items-center"
                style={{ cursor: 'pointer' }}
                onClick={() => toggleCluster(topic.cluster_id)}
              >
                <div>
                  <span className={`badge ${getBadgeClass(topic.priority_label)} me-2`}>
                    {topic.priority_label}
                  </span>
                  <strong>{topic.topic_name || topic.top_terms.slice(0, 3).join(', ')}</strong>
                  <span className="text-muted ms-2">
                    ({topic.total_questions} questions, appeared in {topic.appeared_in_papers} paper{topic.appeared_in_papers !== 1 ? 's' : ''})
                  </span>
                </div>
                <span>{expandedCluster === topic.cluster_id ? '▲' : '▼'}</span>
              </div>

              {expandedCluster === topic.cluster_id && (
                <div className="card-body">
                  <p className="text-muted small">
                    Appeared in: {topic.paper_names.join(', ')}
                  </p>
                  <ul className="list-group list-group-flush mb-3">
                    {topic.questions.map((q) => (
                      <li key={q.id} className="list-group-item">
                        <small className="text-muted">Q{q.question_number} — {q.paper}</small>
                        <div>{q.text}</div>
                      </li>
                    ))}
                  </ul>

                  {user && (
                    <div className="border-top pt-3">
                      <label className="form-label small text-muted">Your Notes</label>
                      {notes[topic.topic_name] && (
                        <div className="alert alert-light py-2 mb-2">
                          {notes[topic.topic_name].note_text}
                        </div>
                      )}
                      <div className="input-group">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Add a note for this topic..."
                          value={noteDrafts[topic.topic_name] || ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [topic.topic_name]: e.target.value }))
                          }
                        />
                        <button
                          className="btn btn-outline-primary"
                          onClick={() => handleSaveNote(topic.topic_name)}
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PriorityReport;