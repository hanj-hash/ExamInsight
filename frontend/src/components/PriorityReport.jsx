import { useState } from 'react';
import { getPriorityReport } from '../services/api';

function PriorityReport() {
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [expandedCluster, setExpandedCluster] = useState(null);

  const handleFetchReport = async () => {
    setError('');
    setLoading(true);
    setReport(null);

    try {
      const response = await getPriorityReport(subject);
      setReport(response.data);
    } catch (err) {
      console.error(err);
      setError('Something went wrong fetching the report.');
    } finally {
      setLoading(false);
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
          <p>
            <strong>{report.total_questions}</strong> questions analyzed across{' '}
            <strong>{report.num_topics}</strong> topics
            {report.subject_filter && (
              <span> for <strong>{report.subject_filter}</strong></span>
            )}
          </p>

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
                  <strong>{topic.top_terms.slice(0, 3).join(', ')}</strong>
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
                  <ul className="list-group list-group-flush">
                    {topic.questions.map((q) => (
                      <li key={q.id} className="list-group-item">
                        <small className="text-muted">Q{q.question_number} — {q.paper}</small>
                        <div>{q.text}</div>
                      </li>
                    ))}
                  </ul>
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