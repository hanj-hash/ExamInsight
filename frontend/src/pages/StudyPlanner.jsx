import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Clock, CheckCircle2, Circle, Loader2, Lock, Flame, Award, Hourglass } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import api from '../services/api';
import AppNav from '../components/AppNav';
import { useAuth } from '../context/AuthContext';

function StudyPlanner() {
  const [searchParams] = useSearchParams();
  const subject = searchParams.get('subject') || '';
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);
  const [progress, setProgress] = useState({});

  useEffect(() => {
    if (!authLoading && !user) {
      // Guest users cannot access Study Planner
      navigate(subject ? `/priority-report?subject=${encodeURIComponent(subject)}` : '/');
    }
  }, [authLoading, user, subject, navigate]);

  useEffect(() => {
    if (!subject || !user) return;
    fetchPlan();
    fetchProgress();
  }, [subject, user]);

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
    if (label === 'High') return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900';
    if (label === 'Medium') return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900';
    return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  };

  // Metrics Calculations
  const studyItems = plan?.study_plan || [];
  const totalTopics = studyItems.length;
  const completedTopics = studyItems.filter((t) => progress[t.topic_name]).length;
  const completionPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const highTopics = studyItems.filter((t) => t.priority_label === 'High');
  const highDone = highTopics.filter((t) => progress[t.topic_name]).length;

  const medTopics = studyItems.filter((t) => t.priority_label === 'Medium');
  const medDone = medTopics.filter((t) => progress[t.topic_name]).length;

  const lowTopics = studyItems.filter((t) => t.priority_label === 'Low');
  const lowDone = lowTopics.filter((t) => progress[t.topic_name]).length;

  const remainingMins = studyItems
    .filter((t) => !progress[t.topic_name])
    .reduce((acc, t) => acc + (t.estimated_minutes || 0), 0);
  const remainingHours = (remainingMins / 60).toFixed(1);

  if (authLoading) return null;

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-navy transition-colors">
        <AppNav subject={subject} />
        <div className="max-w-md mx-auto px-6 pt-28 pb-12 text-center">
          <Lock className="w-12 h-12 text-accent mx-auto mb-4" />
          <h2 className="text-xl font-bold text-navy dark:text-white mb-2">Member Feature Only</h2>
          <p className="text-slate-500 text-sm mb-6">
            Study Planner is available for logged-in users. As a guest, please use the Quick Study Session on the Priority Report page.
          </p>
          <Button onClick={() => navigate(`/priority-report?subject=${encodeURIComponent(subject)}`)}>
            Back to Priority Report
          </Button>
        </div>
      </div>
    );
  }

  // SVG Circular Progress Calculations
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completionPercentage / 100) * circumference;

  return (
    <div className="min-h-screen bg-slate-50/80 dark:bg-navy bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-red-50/30 via-slate-50 to-slate-100/80 dark:from-slate-900 dark:via-navy dark:to-slate-950 transition-colors pb-16">
      <AppNav subject={subject} />

      <div className="max-w-4xl mx-auto px-6 pt-24 pb-16">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-6 h-6 text-accent" />
              <h1 className="text-3xl font-black text-navy dark:text-white tracking-tight">
                Study Planner
              </h1>
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-sm">
              Smart study timeline for <strong>{subject}</strong>. Check off topics as you study.
            </p>
          </div>
          <Badge className="bg-accent/10 text-accent dark:bg-accent/20 border-accent/20 px-3 py-1 text-xs font-bold">
            {subject}
          </Badge>
        </div>

        {loading && (
          <div className="flex items-center gap-2 text-slate-500 py-12">
            <Loader2 className="w-5 h-5 animate-spin text-accent" />
            Building your personalized study roadmap...
          </div>
        )}

        {error && <p className="text-accent mb-4 font-semibold">{error}</p>}

        {plan && (
          <>
            {/* Interactive Progress & Visualization Header */}
            <Card className="p-6 mb-8 border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/80 shadow-md rounded-3xl backdrop-blur-md">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                
                {/* SVG Donut Progress Indicator */}
                <div className="md:col-span-4 flex flex-col items-center justify-center p-4 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800">
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        className="text-slate-100 dark:text-slate-800 stroke-current"
                        strokeWidth="10"
                        fill="transparent"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        className="text-accent stroke-current transition-all duration-700 ease-out"
                        strokeWidth="10"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        fill="transparent"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-black text-navy dark:text-white leading-none">
                        {completionPercentage}%
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        Completed
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-3">
                    {completedTopics} of {totalTopics} Topics Studied
                  </p>
                </div>

                {/* Priority Progress Breakdown Bars */}
                <div className="md:col-span-8 space-y-4 pl-0 md:pl-2">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    <span>Priority Breakdown</span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Hourglass className="w-3.5 h-3.5 text-accent" /> {remainingHours} hrs remaining
                    </span>
                  </div>

                  {/* High Priority Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-bold">
                        <Flame className="w-3.5 h-3.5" /> High Priority
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {highDone} / {highTopics.length} done
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 transition-all duration-500"
                        style={{ width: `${highTopics.length ? (highDone / highTopics.length) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Medium Priority Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold">
                        <Award className="w-3.5 h-3.5" /> Medium Priority
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {medDone} / {medTopics.length} done
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${medTopics.length ? (medDone / medTopics.length) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Low Priority Bar */}
                  {lowTopics.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-bold">
                          Low Priority
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {lowDone} / {lowTopics.length} done
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-400 dark:bg-slate-600 transition-all duration-500"
                          style={{ width: `${lowTopics.length ? (lowDone / lowTopics.length) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </Card>

            {/* Topic Study List */}
            <div className="space-y-3">
              {plan.study_plan.map((item, index) => {
                const isChecked = Boolean(progress[item.topic_name]);
                return (
                  <Card
                    key={`${item.topic_name}-${index}`}
                    className={`p-5 transition-all duration-200 border rounded-2xl ${
                      isChecked
                        ? 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/60 opacity-85'
                        : 'bg-white/95 dark:bg-slate-900/80 border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <button
                        onClick={() => toggleStudied(item.topic_name)}
                        className="mt-1 shrink-0 group focus:outline-none"
                        title={isChecked ? 'Mark as unstudied' : 'Mark as studied'}
                      >
                        {isChecked ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-500 fill-emerald-100 dark:fill-emerald-950 transition-transform group-hover:scale-110" />
                        ) : (
                          <Circle className="w-6 h-6 text-slate-300 dark:text-slate-600 hover:text-accent transition-transform group-hover:scale-110" />
                        )}
                      </button>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <span className="text-xs font-black text-slate-400">#{item.study_order}</span>
                          <span
                            className={`font-bold text-base ${
                              isChecked
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-navy dark:text-white'
                            }`}
                          >
                            {item.topic_name}
                          </span>
                          <Badge className={priorityStyle(item.priority_label)}>
                            {item.priority_label} Priority
                          </Badge>
                          {item.dominant_difficulty !== 'Unknown' && (
                            <Badge variant="outline" className="text-xs text-slate-500 border-slate-200 dark:border-slate-700 font-medium">
                              {item.dominant_difficulty}
                            </Badge>
                          )}
                        </div>

                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                          ⏱ ~{item.estimated_minutes} mins · 📝 {item.total_questions} questions · 📄 Appeared in {item.appeared_in_papers} papers
                        </p>

                        {item.sample_questions && item.sample_questions.length > 0 && (
                          <div className="bg-slate-50 dark:bg-slate-950/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              Sample Question Preview
                            </p>
                            <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                              {item.sample_questions.map((q, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <span className="text-accent font-bold">•</span>
                                  <span>{q}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default StudyPlanner;