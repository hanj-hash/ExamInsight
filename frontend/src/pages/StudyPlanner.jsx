import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import api from '../services/api';
import AppNav from '../components/AppNav';

function StudyPlanner() {
  const [searchParams] = useSearchParams();
  const subject = searchParams.get('subject') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);
  const [progress, setProgress] = useState({});

  useEffect(() => {
    if (!subject) return;
    fetchPlan();
    fetchProgress();
  }, [subject]);

  const fetchPlan = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/papers/study_plan/', { params: { subject } });
      setPlan(res.data);
    } catch (err) {
      console.error(err);
      setError('Could not load study plan for this subject.');
    } finally {
      setLoading(false);
    }
  };

  const fetchProgress = async () => {
    try {
      const res = await api.get('/progress/list_progress/', { params: { subject } });
      const map = {};
      res.data.forEach((p) => { map[p.topic_name] = p.studied; });
      setProgress(map);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStudied = async (topicName) => {
    setProgress((prev) => ({ ...prev, [topicName]: !prev[topicName] }));
    try {
      await api.post('/progress/toggle/', { subject, topic_name: topicName });
    } catch (err) {
      console.error(err);
      setProgress((prev) => ({ ...prev, [topicName]: !prev[topicName] }));
    }
  };

  const priorityStyle = (label) => {
    if (label === 'High') return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300';
    if (label === 'Medium') return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
    return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  };

  const studiedCount = Object.values(progress).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-white dark:bg-navy transition-colors">
      <AppNav subject={subject} />

      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="flex items-center gap-2 mb-2">
          <Clock className="w-5 h-5 text-accent" />
          <h1 className="text-2xl font-extrabold text-navy dark:text-white">Your Study Plan</h1>
        </div>
        <p className="text-slate-600 dark:text-slate-300 mb-8">
          Recommended study order for <strong>{subject}</strong>, combining priority and difficulty.
        </p>

        {loading && (
          <div className="flex items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Building your plan...
          </div>
        )}

        {error && <p className="text-accent">{error}</p>}

        {plan && (
          <>
            <Card className="p-4 mb-6 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div>
                <p className="text-sm text-slate-500">{studiedCount} of {plan.total_topics} topics studied</p>
                <p className="text-xs text-slate-400">Estimated total time: {plan.total_estimated_hours} hours</p>
              </div>
              <div className="w-32 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-accent transition-all" style={{ width: `${(studiedCount / plan.total_topics) * 100}%` }} />
              </div>
            </Card>

            <div className="space-y-3">
              {plan.study_plan.map((item, index) => (
                <Card key={`${item.topic_name}-${index}`} className="p-5">
                  <div className="flex items-start gap-3">
                    <button onClick={() => toggleStudied(item.topic_name)} className="mt-0.5 shrink-0">
                      {progress[item.topic_name] ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300" />
                      )}
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-medium text-slate-400">#{item.study_order}</span>
                        <span className={`font-semibold ${progress[item.topic_name] ? 'line-through text-slate-400' : 'text-navy dark:text-white'}`}>
                          {item.topic_name}
                        </span>
                        <Badge className={priorityStyle(item.priority_label)}>{item.priority_label}</Badge>
                        {item.dominant_difficulty !== 'Unknown' && (
                          <Badge variant="outline" className="text-slate-500 border-slate-300 dark:border-slate-600">
                            {item.dominant_difficulty}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mb-2">
                        ~{item.estimated_minutes} min · {item.total_questions} questions · appeared in {item.appeared_in_papers} papers
                      </p>
                      <ul className="text-xs text-slate-500 space-y-0.5">
                        {item.sample_questions.map((q, i) => <li key={i}>• {q}</li>)}
                      </ul>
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

export default StudyPlanner;