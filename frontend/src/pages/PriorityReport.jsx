import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft, ChevronDown, TrendingUp, Loader2, Download,
  BookmarkCheck, Zap, BookOpen, Target, Flame, Star, AlertCircle
} from 'lucide-react';
import { getPriorityReport, saveReport, createNote, getNotes, downloadPriorityReport, triggerFileDownload, parseBlobError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import QuickStudySession from '@/components/QuickStudySession';
import AppNav from '@/components/AppNav';
import AmbientBackground from '@/components/AmbientBackground';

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
  const [showQuickStudy, setShowQuickStudy] = useState(false);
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
      setTimeout(() => setSaveStatus(''), 2500);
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

  const getPriorityConfig = (label) => {
    if (label === 'High') return {
      badge: 'badge-high',
      icon: Flame,
      iconColor: '#f87171',
      barColor: 'linear-gradient(90deg, #dc2626, #ef4444)',
      rankBg: 'rgba(220,38,38,0.12)',
      rankBorder: 'rgba(220,38,38,0.25)',
    };
    if (label === 'Medium') return {
      badge: 'badge-medium',
      icon: Target,
      iconColor: '#fbbf24',
      barColor: 'linear-gradient(90deg, #d97706, #f59e0b)',
      rankBg: 'rgba(217,119,6,0.1)',
      rankBorder: 'rgba(217,119,6,0.2)',
    };
    return {
      badge: 'badge-low',
      icon: BookOpen,
      iconColor: '#60a5fa',
      barColor: 'linear-gradient(90deg, #2563eb, #3b82f6)',
      rankBg: 'rgba(37,99,235,0.08)',
      rankBorder: 'rgba(37,99,235,0.18)',
    };
  };

  const highCount = report?.priority_ranked_topics?.filter(t => t.priority_label === 'High').length || 0;
  const mediumCount = report?.priority_ranked_topics?.filter(t => t.priority_label === 'Medium').length || 0;
  const lowCount = report?.priority_ranked_topics?.filter(t => t.priority_label === 'Low').length || 0;

  return (
    <div className="min-h-screen text-white" style={{ background: 'linear-gradient(160deg, #0a0f1e 0%, #0f172a 60%, #0a0f1e 100%)' }}>
      <AppNav subject={subject} />
      <AmbientBackground />

      <div className="relative z-10 max-w-3xl mx-auto px-6 pt-24 pb-20">

        {/* Action buttons */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
          <Link to="/upload" className="flex items-center gap-1.5 text-slate-400 hover:text-white transition text-sm font-medium">
            <ArrowLeft className="w-4 h-4" />
            Upload more
          </Link>
          <div className="flex items-center gap-2 flex-wrap">
            {report && (
              <>
                <button
                  onClick={() => handleDownload('pdf')}
                  disabled={downloading === 'pdf'}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloading === 'pdf' ? 'Downloading...' : 'PDF'}
                </button>
                <button
                  onClick={() => handleDownload('docx')}
                  disabled={downloading === 'docx'}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloading === 'docx' ? 'Downloading...' : 'Word'}
                </button>
                <button
                  onClick={() => setShowQuickStudy(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all"
                  style={{ background: 'rgba(225,29,72,0.15)', border: '1px solid rgba(225,29,72,0.3)', color: '#fb7185' }}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Quick Study
                </button>
                {user && (
                  <button
                    onClick={handleSaveReport}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all"
                    style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', color: '#34d399' }}
                  >
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    {saveStatus || 'Save Report'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-rose-400" />
            <span className="text-sm font-bold text-rose-400 tracking-wide uppercase">Priority Report</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-2">
            What should you study first?
          </h1>
          <p className="text-slate-400">
            Priority ranking for <span className="text-white font-semibold">{subject}</span>, based on topic frequency across your uploaded papers.
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center gap-3 py-16 justify-center">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                 style={{ background: 'rgba(225,29,72,0.12)', border: '1px solid rgba(225,29,72,0.2)' }}>
              <Loader2 className="w-5 h-5 text-rose-400 animate-spin" />
            </div>
            <div>
              <p className="text-white font-semibold">Analyzing topics...</p>
              <p className="text-slate-500 text-sm">Running NLP clustering on your papers</p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 px-4 py-4 rounded-xl"
               style={{ background: 'rgba(225,29,72,0.08)', border: '1px solid rgba(225,29,72,0.25)' }}>
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-rose-300 font-medium">Could not load report</p>
              <p className="text-rose-400/70 text-sm mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {report && (
          <>
            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 mb-8">
              {[
                { label: 'Questions Analyzed', value: report.total_questions, color: '#fb7185', bg: 'rgba(225,29,72,0.08)', border: 'rgba(225,29,72,0.18)' },
                { label: 'Topics Found', value: report.num_topics, color: '#a78bfa', bg: 'rgba(124,58,237,0.08)', border: 'rgba(124,58,237,0.18)' },
                { label: 'Papers Uploaded', value: (report.priority_ranked_topics?.[0]?.appeared_in_papers || '—'), color: '#34d399', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.18)' },
              ].map((stat, i) => (
                <div key={i} className="rounded-xl px-4 py-4 text-center"
                     style={{ background: stat.bg, border: `1px solid ${stat.border}` }}>
                  <div className="text-2xl font-extrabold mb-0.5" style={{ color: stat.color }}>{stat.value}</div>
                  <div className="text-xs text-slate-400 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Priority legend */}
            <div className="flex items-center gap-4 mb-5 text-xs">
              <span className="text-slate-500 font-medium">Priority:</span>
              {[
                { label: `High (${highCount})`, cls: 'badge-high' },
                { label: `Medium (${mediumCount})`, cls: 'badge-medium' },
                { label: `Low (${lowCount})`, cls: 'badge-low' },
              ].map((b, i) => (
                <span key={i} className={`px-2.5 py-1 rounded-md text-xs font-bold ${b.cls}`}>{b.label}</span>
              ))}
            </div>

            {/* Topic cards */}
            <div className="space-y-3">
              {report.priority_ranked_topics.map((topic, idx) => {
                const config = getPriorityConfig(topic.priority_label);
                const PriorityIcon = config.icon;
                const isOpen = expanded === topic.topic_name;

                return (
                  <div
                    key={topic.topic_name}
                    className="topic-card rounded-2xl overflow-hidden"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: `1px solid rgba(255,255,255,0.08)`,
                    }}
                  >
                    {/* Card Header */}
                    <button
                      onClick={() => setExpanded(isOpen ? null : topic.topic_name)}
                      className="w-full px-5 py-4 text-left flex items-center gap-3"
                    >
                      {/* Rank */}
                      <div className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs font-black"
                           style={{ background: config.rankBg, border: `1px solid ${config.rankBorder}`, color: config.iconColor }}>
                        {idx + 1}
                      </div>

                      {/* Priority icon */}
                      <PriorityIcon className="w-4 h-4 shrink-0" style={{ color: config.iconColor }} />

                      {/* Topic name */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white text-sm truncate">{topic.topic_name}</span>
                          <span className={`px-2 py-0.5 rounded-md text-xs font-bold shrink-0 ${config.badge}`}>
                            {topic.priority_label}
                          </span>
                        </div>
                        {/* Confidence bar */}
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)', maxWidth: '100px' }}>
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${topic.confidence_score}%`,
                                background: config.barColor,
                              }}
                            />
                          </div>
                          <span className="text-xs text-slate-500 font-medium">{topic.confidence_score}/100</span>
                          <span className="text-xs text-slate-600">·</span>
                          <span className="text-xs text-slate-500">{topic.total_questions}Q · {topic.appeared_in_papers} papers</span>
                        </div>
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {/* Expanded content */}
                    {isOpen && (
                      <div className="px-5 pb-5 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                        <div className="pt-4 space-y-4">

                          {/* Why this priority */}
                          {topic.priority_reasons && (
                            <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                                <Star className="w-3 h-3 text-amber-400" />
                                Why this priority?
                              </p>
                              <ul className="space-y-1.5">
                                {topic.priority_reasons.map((reason, i) => (
                                  <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                    <span className="text-rose-400 mt-0.5 shrink-0">›</span>
                                    {reason}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Paper appearances */}
                          <p className="text-xs text-slate-500">
                            <span className="text-slate-400 font-medium">Appeared in: </span>
                            {topic.paper_names.join(', ')}
                          </p>

                          {/* Questions list */}
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Sample Questions</p>
                            {topic.questions.slice(0, 4).map((q) => (
                              <div key={q.id} className="rounded-lg px-3 py-2.5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <span className="text-xs text-slate-500 block mb-0.5">
                                  Q{q.question_number} — {q.paper}
                                </span>
                                <span className="text-sm text-slate-200 leading-relaxed">{q.text}</span>
                              </div>
                            ))}
                            {topic.questions.length > 4 && (
                              <p className="text-xs text-slate-500 text-center">+{topic.questions.length - 4} more questions</p>
                            )}
                          </div>

                          {/* Notes (logged in users) */}
                          {user && (
                            <div className="border-t pt-3" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-2">
                                Your Notes
                              </label>
                              {notes[topic.topic_name] && (
                                <div className="text-sm text-slate-300 rounded-lg px-3 py-2 mb-2"
                                     style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                  {notes[topic.topic_name].note_text}
                                </div>
                              )}
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="Add a study note..."
                                  value={noteDrafts[topic.topic_name] || ''}
                                  onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [topic.topic_name]: e.target.value }))}
                                  onKeyDown={(e) => e.key === 'Enter' && handleSaveNote(topic.topic_name)}
                                  className="flex-1 text-sm px-3 py-2 rounded-lg text-slate-200 placeholder-slate-600 outline-none transition"
                                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
                                />
                                <button
                                  onClick={() => handleSaveNote(topic.topic_name)}
                                  className="px-3 py-2 rounded-lg text-xs font-bold transition-all"
                                  style={{ background: 'rgba(225,29,72,0.15)', border: '1px solid rgba(225,29,72,0.3)', color: '#fb7185' }}
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {showQuickStudy && (
        <QuickStudySession
          topics={report.priority_ranked_topics}
          onClose={() => setShowQuickStudy(false)}
        />
      )}
    </div>
  );
}

export default PriorityReport;
