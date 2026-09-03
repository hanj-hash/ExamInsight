import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, FileText, Sparkles, StickyNote, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { getSavedReports, getMyPapers, getNotes } from '../services/api';
import AppNav from '../components/AppNav';

function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [papers, setPapers] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) navigate('/');
  }, [authLoading, user]);

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const [reportsRes, papersRes, notesRes] = await Promise.all([
        getSavedReports(), getMyPapers(), getNotes()
      ]);
      setReports(reportsRes.data);
      setPapers(papersRes.data);
      setNotes(notesRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) return null;

  const subjects = [...new Set(papers.map((p) => p.subject))];
  const priorityReports = reports.filter((r) => r.report_type === 'priority');
  const predictedReports = reports.filter((r) => r.report_type === 'predicted_paper');

  const statCard = (label, count, icon) => (
    <Card className="p-4 flex items-center gap-3">
      {icon}
      <div>
        <p className="text-2xl font-bold text-navy dark:text-white">{count}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen bg-white dark:bg-navy transition-colors">
      <AppNav />

      <div className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-extrabold text-navy dark:text-white mb-1">
          Good to see you, {user?.username}
        </h1>
        <p className="text-slate-600 dark:text-slate-300 mb-6">What are you studying today?</p>

        <Link to="/upload">
          <Button className="bg-accent hover:bg-red-700 text-white mb-8">
            <Plus className="w-4 h-4 mr-1.5" />
            Analyze New Papers
          </Button>
        </Link>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {statCard('Subjects', subjects.length, <FileText className="w-5 h-5 text-accent" />)}
          {statCard('Priority Reports', priorityReports.length, <Sparkles className="w-5 h-5 text-accent" />)}
          {statCard('Predicted Papers', predictedReports.length, <Sparkles className="w-5 h-5 text-accent" />)}
          {statCard('Notes', notes.length, <StickyNote className="w-5 h-5 text-accent" />)}
        </div>

        <Tabs defaultValue="subjects">
          <TabsList className="mb-4">
            <TabsTrigger value="subjects">Subjects</TabsTrigger>
            <TabsTrigger value="priority">Priority Reports</TabsTrigger>
            <TabsTrigger value="predicted">Predicted Papers</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          <TabsContent value="subjects">
            {subjects.length === 0 && !loading && (
              <p className="text-sm text-slate-400">No subjects yet — upload your first paper.</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {subjects.map((subj) => (
                <Link key={subj} to={`/priority-report?subject=${encodeURIComponent(subj)}`}>
                  <Card className="px-4 py-3 flex items-center justify-between hover:border-accent transition">
                    <span className="text-navy dark:text-white font-medium">{subj}</span>
                    <span className="text-slate-400">→</span>
                  </Card>
                </Link>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="priority">
            {priorityReports.length === 0 && !loading && <p className="text-sm text-slate-400">No saved priority reports yet.</p>}
            <div className="space-y-2">
              {priorityReports.map((r) => (
                <Link key={r.id} to={`/priority-report?subject=${encodeURIComponent(r.subject)}`}>
                  <Card className="px-4 py-3 flex items-center gap-3 hover:border-accent transition">
                    <FileText className="w-4 h-4 text-accent" />
                    <div>
                      <p className="text-sm font-medium text-navy dark:text-white">{r.subject}</p>
                      <p className="text-xs text-slate-400">Saved {new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="predicted">
            {predictedReports.length === 0 && !loading && <p className="text-sm text-slate-400">No saved predicted papers yet.</p>}
            <div className="space-y-2">
              {predictedReports.map((r) => (
                <Link key={r.id} to={`/predicted-paper?subject=${encodeURIComponent(r.subject)}`}>
                  <Card className="px-4 py-3 flex items-center gap-3 hover:border-accent transition">
                    <Sparkles className="w-4 h-4 text-accent" />
                    <div>
                      <p className="text-sm font-medium text-navy dark:text-white">{r.subject}</p>
                      <p className="text-xs text-slate-400">Saved {new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="notes">
            {notes.length === 0 && !loading && <p className="text-sm text-slate-400">No notes yet — add one from a Priority Report topic.</p>}
            <div className="space-y-2">
              {notes.map((n) => (
                <Link key={n.id} to={`/priority-report?subject=${encodeURIComponent(n.subject)}`}>
                  <Card className="px-4 py-3 hover:border-accent transition">
                    <p className="text-xs text-slate-400 mb-1">{n.subject} · {n.topic_name}</p>
                    <p className="text-sm text-navy dark:text-white">{n.note_text}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {papers.length > 0 && (
          <div className="mt-10 pt-6 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-2">
              <History className="w-4 h-4" /> Upload History
            </h2>
            <div className="space-y-1">
              {papers.map((p) => (
                <p key={p.id} className="text-sm text-slate-500">
                  {p.title} — {p.subject} ({p.year})
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;