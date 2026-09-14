import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Repeat, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import api from '../services/api';
import AppNav from '@/components/AppNav';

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
    if (score >= 0.9) return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300';
    if (score >= 0.7) return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
    return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  };

  return (
    <div className="min-h-screen bg-white dark:bg-navy transition-colors">
      {/* <nav className="flex items-center px-8 py-5 border-b border-slate-100 dark:border-slate-800">
        <Link to={`/priority-report?subject=${subject}`} className="flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-navy dark:hover:text-white transition">
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">Back</span>
        </Link>
      </nav> */}
      <AppNav subject={subject} />
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="flex items-center gap-2 mb-2">
          <Repeat className="w-5 h-5 text-accent" />
          <h1 className="text-2xl font-extrabold text-navy dark:text-white">
            Repeated Questions
          </h1>
        </div>
        <p className="text-slate-600 dark:text-slate-300 mb-8">
          Questions that have appeared multiple times across your {subject} papers —
          the strongest sign a topic will show up again.
        </p>

        {loading && (
          <div className="flex items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking for repeats...
          </div>
        )}

        {error && <p className="text-accent">{error}</p>}

        {data && (
          <>
            <p className="text-sm text-slate-500 mb-6">
              {data.repeated_pairs_found} repeated pair{data.repeated_pairs_found !== 1 ? 's' : ''} found
              across {data.total_questions_checked} questions
            </p>

            {data.matches.length === 0 && (
              <p className="text-slate-500">No strongly repeated questions found yet.</p>
            )}

            <div className="space-y-3">
              {data.matches.map((match, i) => (
                <Card key={i} className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <Badge className={confidenceStyle(match.similarity_score)}>
                      {match.similarity_score === 1
                        ? 'Exact repeat'
                        : `${Math.round(match.similarity_score * 100)}% similar`}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-slate-400">{match.question_1.paper} ({match.question_1.year}) · {match.question_1.marks} marks</p>
                      <p className="text-sm text-navy dark:text-white">{match.question_1.text}</p>
                    </div>
                    <div className="border-t border-dashed border-slate-200 dark:border-slate-700"></div>
                    <div>
                      <p className="text-xs text-slate-400">{match.question_2.paper} ({match.question_2.year}) · {match.question_2.marks} marks</p>
                      <p className="text-sm text-navy dark:text-white">{match.question_2.text}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default QuestionExplorer;