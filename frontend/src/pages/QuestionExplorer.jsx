import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Repeat, Loader2, AlertCircle, Link2 } from 'lucide-react';
import api from '../services/api';
import AppNav from '@/components/AppNav';
import AmbientBackground from '@/components/AmbientBackground';

function QuestionExplorer() {
  const [searchParams] = useSearchParams();
  const subject = searchParams.get('subject') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!subject) return;
    fetchMatches();
  }, [subject]);

  const fetchMatches = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/papers/repeated_questions/', { params: { subject } });
      setData(res.data);
    } catch (err) {
      console.error(err);
      setError('Could not load repeated questions for this subject.');
    } finally {
      setLoading(false);
    }
  };

  const confidenceStyle = (score) => {
    if (score >= 0.9) return 'bg-rose-500/20 text-rose-300 border border-rose-500/30';
    if (score >= 0.7) return 'bg-amber-500/20 text-amber-300 border border-amber-500/30';
    return 'bg-slate-800 text-slate-300 border border-slate-700';
  };

  const similarityLabel = (score) => {
    if (score >= 0.99) return 'Exact Repeat';
    if (score >= 0.8) return `${Math.round(score * 100)}% Similar`;
    return `${Math.round(score * 100)}% Related`;
  };

  const similarityStyle = (score) => {
    if (score >= 0.99) return { background: 'rgba(220,38,38,0.15)', color: '#fca5a5', border: '1px solid rgba(220,38,38,0.3)' };
    if (score >= 0.8) return { background: 'rgba(217,119,6,0.15)', color: '#fcd34d', border: '1px solid rgba(217,119,6,0.3)' };
    return { background: 'rgba(37,99,235,0.12)', color: '#93c5fd', border: '1px solid rgba(37,99,235,0.25)' };
  };

  return (
    <div className="min-h-screen text-white pb-16" style={{ background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 50%, #0a0f1e 100%)' }}>
      <AppNav subject={subject} />
      <AmbientBackground />

      <div className="relative z-10 max-w-3xl mx-auto px-6 pt-24 pb-16">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Repeat className="w-5 h-5 text-rose-400" />
            <span className="text-sm font-bold text-rose-400 tracking-wide uppercase">Repeated Questions</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">
            Questions asked more than once
          </h1>
          <p className="text-slate-400">
            Across your <span className="text-white font-semibold">{subject}</span> papers — the strongest sign a topic will appear again.
          </p>
        </div>

        {loading && (
          <div className="flex items-center gap-3 py-12 justify-center">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                 style={{ background: 'rgba(225,29,72,0.12)', border: '1px solid rgba(225,29,72,0.2)' }}>
              <Loader2 className="w-5 h-5 text-rose-400 animate-spin" />
            </div>
            <div>
              <p className="text-white font-semibold">Scanning for repeats...</p>
              <p className="text-slate-500 text-sm">Comparing questions across all papers</p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 px-4 py-4 rounded-xl"
               style={{ background: 'rgba(225,29,72,0.08)', border: '1px solid rgba(225,29,72,0.25)' }}>
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <p className="text-rose-300">{error}</p>
          </div>
        )}

        {data && (
          <>
            {/* Stats */}
            <div className="flex items-center gap-4 mb-6">
              <div className="px-4 py-3 rounded-xl text-center"
                   style={{ background: 'rgba(225,29,72,0.08)', border: '1px solid rgba(225,29,72,0.18)' }}>
                <div className="text-2xl font-extrabold text-rose-400">{data.repeated_pairs_found}</div>
                <div className="text-xs text-slate-500">Repeated Pairs</div>
              </div>
              <div className="px-4 py-3 rounded-xl text-center"
                   style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.18)' }}>
                <div className="text-2xl font-extrabold text-violet-400">{data.total_questions_checked}</div>
                <div className="text-xs text-slate-500">Questions Checked</div>
              </div>
            </div>

            {data.matches.length === 0 && (
              <div className="text-center py-12 rounded-2xl"
                   style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <Link2 className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-500">No strongly repeated questions found yet.</p>
                <p className="text-slate-600 text-sm mt-1">Upload more papers to improve detection.</p>
              </div>
            )}

            <div className="space-y-3">
              {data.matches.map((match, i) => (
                <div key={i} className="rounded-2xl overflow-hidden topic-card"
                     style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div className="flex items-center justify-between px-5 py-3 border-b"
                       style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-md" style={similarityStyle(match.similarity_score)}>
                      {similarityLabel(match.similarity_score)}
                    </span>
                    <span className="text-xs text-slate-600">Pair #{i + 1}</span>
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)' }}>
                      <p className="text-xs text-slate-500 mb-1">{match.question_1.paper} · {match.question_1.marks} marks</p>
                      <p className="text-sm text-slate-200">{match.question_1.text}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
                      <span className="text-xs text-slate-600">also in</span>
                      <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
                    </div>
                    <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)' }}>
                      <p className="text-xs text-slate-500 mb-1">{match.question_2.paper} · {match.question_2.marks} marks</p>
                      <p className="text-sm text-slate-200">{match.question_2.text}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default QuestionExplorer;