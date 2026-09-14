import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, TrendingUp, Loader2, Download, BookmarkCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getPriorityReport, saveReport, createNote, getNotes, downloadPriorityReport, triggerFileDownload, parseBlobError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AppNav from '@/components/AppNav';

function PriorityReport() {
  const [searchParams] = useSearchParams();
  const subject = searchParams.get('subject') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [downloading, setDownloading] = useState('');
  const [notes, setNotes] = useState({});
  const [noteDrafts, setNoteDrafts] = useState({});

  const { user } = useAuth();

  useEffect(() => {
    if (!subject) return;
    fetchReport();
  }, [subject]);

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getPriorityReport(subject);
      setReport(res.data);

      if (user) {
        const notesRes = await getNotes(subject);
        const map = {};
        notesRes.data.forEach((n) => { map[n.topic_name] = n; });
        setNotes(map);
      }
    } catch (err) {
      console.error(err);
      setError('Could not load the report for this subject.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReport = async () => {
    setSaveStatus('Saving...');
    try {
      await saveReport(subject, 'priority', report);
      setSaveStatus('Saved!');
      setTimeout(() => setSaveStatus(''), 2000);
    } catch {
      setSaveStatus('Failed to save.');
    }
  };

  const handleDownload = async (format) => {
    setDownloading(format);
    try {
      const blob = await downloadPriorityReport(subject, format);
      if (blob) {
        triggerFileDownload(blob, `priority_report_${subject.replace(/\s+/g, '_')}.${format}`);
      }
    } catch (err) {
      console.error(err);
      const msg = await parseBlobError(err);
      alert(`Download failed: ${msg}`);
    } finally {
      setDownloading('');
    }
  };

  const handleSaveNote = async (topicName) => {
    const text = noteDrafts[topicName] || '';
    if (!text.trim()) return;
    const res = await createNote(subject, topicName, text);
    setNotes((prev) => ({ ...prev, [topicName]: res.data }));
    setNoteDrafts((prev) => ({ ...prev, [topicName]: '' }));
  };

  const priorityStyle = (label) => {
    if (label === 'High') return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300';
    if (label === 'Medium') return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
    return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  };

  return (
    <div className="min-h-screen bg-white dark:bg-navy transition-colors">
      <AppNav subject={subject} />

      <div className="flex justify-end gap-2 px-8 pt-4 max-w-3xl mx-auto">
        {report && (
          <>
            <Button variant="outline" size="sm" onClick={() => handleDownload('pdf')} disabled={downloading === 'pdf'}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              {downloading === 'pdf' ? 'Downloading...' : 'PDF'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleDownload('docx')} disabled={downloading === 'docx'}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              {downloading === 'docx' ? 'Downloading...' : 'Word'}
            </Button>
          </>
        )}
        {report && user && (
          <Button variant="outline" size="sm" onClick={handleSaveReport}>
            <BookmarkCheck className="w-3.5 h-3.5 mr-1.5" />
            {saveStatus || 'Save Report'}
          </Button>
        )}
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-5 h-5 text-accent" />
          <h1 className="text-2xl font-extrabold text-navy dark:text-white">
            What should you study first?
          </h1>
        </div>
        <p className="text-slate-600 dark:text-slate-300 mb-8">
          Priority ranking for <strong>{subject}</strong>, based on how often each topic
          appeared across your uploaded papers.
        </p>

        {loading && (
          <div className="flex items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading report...
          </div>
        )}

        {error && <p className="text-accent">{error}</p>}

        {report && (
          <>
            <p className="text-sm text-slate-500 mb-6">
              {report.total_questions} questions analyzed across {report.num_topics} topics
            </p>

            <div className="space-y-3">
              {report.priority_ranked_topics.map((topic) => (
                <Card key={topic.topic_name} className="overflow-hidden py-0">
                  <button
                    onClick={() => setExpanded(expanded === topic.topic_name ? null : topic.topic_name)}
                    className="w-full flex items-center justify-between px-5 py-4 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Badge className={priorityStyle(topic.priority_label)}>
                        {topic.priority_label}
                      </Badge>
                      <span className="font-semibold text-navy dark:text-white">
                        {topic.topic_name}
                      </span>
                      {topic.confidence_score !== undefined && (
                        <span className="text-xs font-medium text-slate-400">
                          {topic.confidence_score}/100
                        </span>
                      )}
                      <span className="text-sm text-slate-500">
                        {topic.total_questions} questions · {topic.appeared_in_papers} papers
                      </span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${expanded === topic.topic_name ? 'rotate-180' : ''}`} />
                  </button>

                  {expanded === topic.topic_name && (
                    <div className="px-5 pb-5 border-t border-slate-100 dark:border-slate-800 pt-4">
                      <p className="text-xs text-slate-500 mb-3">
                        Appeared in: {topic.paper_names.join(', ')}
                      </p>

                      {topic.priority_reasons && (
                        <div className="mb-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
                          <p className="text-xs font-medium text-slate-500 mb-1.5">Why this priority?</p>
                          <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
                            {topic.priority_reasons.map((reason, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-accent mt-0.5">•</span>
                                {reason}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <ul className="space-y-2 mb-4">
                        {topic.questions.slice(0, 4).map((q) => (
                          <li key={q.id} className="text-sm text-slate-700 dark:text-slate-300">
                            <span className="text-xs text-slate-400 block">
                              Q{q.question_number} — {q.paper}
                            </span>
                            {q.text}
                          </li>
                        ))}
                      </ul>

                      {user && (
                        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                          <label className="text-xs font-medium text-slate-500 block mb-2">
                            Your Notes
                          </label>
                          {notes[topic.topic_name] && (
                            <p className="text-sm bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-2 mb-2">
                              {notes[topic.topic_name].note_text}
                            </p>
                          )}
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Add a note..."
                              value={noteDrafts[topic.topic_name] || ''}
                              onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [topic.topic_name]: e.target.value }))}
                              className="flex-1 text-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 bg-white dark:bg-slate-900"
                            />
                            <Button size="sm" onClick={() => handleSaveNote(topic.topic_name)}>
                              Save
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default PriorityReport;
