import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, FileText, Sparkles, StickyNote, History, Trash2, Download, BookOpen, Calendar, HelpCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../context/AuthContext';
import {
  getSavedReports, getMyPapers, getNotes, deleteSavedReport, deleteNote,
  downloadPriorityReport, downloadPredictedPaper, triggerFileDownload, parseBlobError
} from '../services/api';
import AppNav from '../components/AppNav';

function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [papers, setPapers] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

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

  const handleDeleteReport = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await deleteSavedReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNote = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await deleteNote(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownloadSaved = async (e, subject, reportType, format, itemKey) => {
    e.preventDefault();
    e.stopPropagation();
    setDownloadingId(`${itemKey}-${format}`);
    try {
      let blob;
      const cleanSubject = subject || '';
      const safeFilename = cleanSubject.replace(/\s+/g, '_');
      if (reportType === 'priority') {
        blob = await downloadPriorityReport(cleanSubject, format);
        triggerFileDownload(blob, `priority_report_${safeFilename}.${format}`);
      } else {
        blob = await downloadPredictedPaper(cleanSubject, format);
        triggerFileDownload(blob, `predicted_paper_${safeFilename}.${format}`);
      }
    } catch (err) {
      console.error(err);
      const msg = await parseBlobError(err);
      alert(`Download failed: ${msg}`);
    } finally {
      setDownloadingId(null);
    }
  };

  if (authLoading || !user) return null;

  const subjects = [...new Set(papers.map((p) => p.subject))];
  const priorityReports = reports.filter((r) => r.report_type === 'priority');
  const predictedReports = reports.filter((r) => r.report_type === 'predicted_paper');

  const statCard = (label, count, icon, sub) => (
    <Card className="p-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm rounded-xl flex items-center justify-between">
      <div>
        <p className="text-3xl font-extrabold text-navy dark:text-white tracking-tight">{count}</p>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-0.5">{label}</p>
        {sub && <p className="text-[11px] text-slate-400 mt-1">{sub}</p>}
      </div>
      <div className="p-3 bg-red-50 dark:bg-red-950/40 rounded-xl text-accent">
        {icon}
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-navy transition-colors pb-16">
      <AppNav />

      <div className="max-w-5xl mx-auto px-6 pt-8">
        {/* Header Hero Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-gradient-to-r from-navy via-slate-900 to-navy dark:from-slate-900 dark:to-slate-950 text-white p-8 rounded-2xl shadow-lg border border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-accent/20 text-accent-light hover:bg-accent/30 border-none px-2.5 py-0.5 text-xs font-medium">
                Student Workspace
              </Badge>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white mb-2">
              Welcome back, {user?.username} 👋
            </h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Track your study progress, access predicted question papers, generate priority reports, and review notes.
            </p>
          </div>
          <Link to="/upload">
            <Button size="lg" className="bg-accent hover:bg-red-600 text-white font-semibold shadow-md shrink-0">
              <Plus className="w-5 h-5 mr-2" />
              Analyze New Papers
            </Button>
          </Link>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCard('Subjects', subjects.length, <BookOpen className="w-6 h-6" />, 'Active Courses')}
          {statCard('Priority Reports', priorityReports.length, <FileText className="w-6 h-6" />, 'Topic Rankings')}
          {statCard('Predicted Papers', predictedReports.length, <Sparkles className="w-6 h-6" />, 'AI Exam Estimates')}
          {statCard('Saved Notes', notes.length, <StickyNote className="w-6 h-6" />, 'Revision Notes')}
        </div>

        {/* Main Content Tabs */}
        <Card className="p-6 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm rounded-xl">
          <Tabs defaultValue="subjects">
            <TabsList className="mb-6 bg-slate-200/80 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700/80 p-1.5 rounded-2xl gap-2 shadow-sm">
              <TabsTrigger value="subjects" className="px-5 py-2.5 text-sm font-bold data-active:bg-white dark:data-active:bg-slate-900 data-active:text-accent dark:data-active:text-white data-active:shadow-md rounded-xl transition-all">
                <BookOpen className="w-4 h-4 mr-2 text-accent" /> Subjects ({subjects.length})
              </TabsTrigger>
              <TabsTrigger value="priority" className="px-5 py-2.5 text-sm font-bold data-active:bg-white dark:data-active:bg-slate-900 data-active:text-accent dark:data-active:text-white data-active:shadow-md rounded-xl transition-all">
                <FileText className="w-4 h-4 mr-2 text-red-500" /> Priority Reports ({priorityReports.length})
              </TabsTrigger>
              <TabsTrigger value="predicted" className="px-5 py-2.5 text-sm font-bold data-active:bg-white dark:data-active:bg-slate-900 data-active:text-accent dark:data-active:text-white data-active:shadow-md rounded-xl transition-all">
                <Sparkles className="w-4 h-4 mr-2 text-amber-500" /> Predicted Papers ({predictedReports.length})
              </TabsTrigger>
              <TabsTrigger value="notes" className="px-5 py-2.5 text-sm font-bold data-active:bg-white dark:data-active:bg-slate-900 data-active:text-accent dark:data-active:text-white data-active:shadow-md rounded-xl transition-all">
                <StickyNote className="w-4 h-4 mr-2 text-emerald-500" /> Saved Notes ({notes.length})
              </TabsTrigger>
            </TabsList>

            {/* SUBJECTS TAB */}
            <TabsContent value="subjects">
              {subjects.length === 0 && !loading && (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <BookOpen className="w-10 h-10 mx-auto text-slate-400 mb-3" />
                  <h3 className="font-bold text-navy dark:text-white text-base">No subjects analyzed yet</h3>
                  <p className="text-sm text-slate-500 max-w-sm mx-auto mb-4">
                    Upload your past exam question papers to unlock priority rankings and AI predictions.
                  </p>
                  <Link to="/upload">
                    <Button size="sm" className="bg-accent hover:bg-red-700 text-white">
                      Upload Papers Now
                    </Button>
                  </Link>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjects.map((subj) => {
                  const subjectPapersCount = papers.filter((p) => p.subject === subj).length;
                  return (
                    <Card key={subj} className="p-5 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-bold text-lg text-navy dark:text-white">{subj}</h3>
                          <Badge variant="outline" className="text-xs">
                            {subjectPapersCount} Paper{subjectPapersCount !== 1 ? 's' : ''}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500 mb-4">
                          Instant AI analysis for priority topics, repeated questions, and exam predictions.
                        </p>
                      </div>

                      {/* Subject Quick Actions */}
                      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <Link to={`/priority-report?subject=${encodeURIComponent(subj)}`} className="min-w-0">
                          <Button variant="outline" size="sm" className="w-full justify-start text-xs font-medium px-2 truncate">
                            <FileText className="w-3 h-3 mr-1 text-accent shrink-0" />
                            <span className="truncate">Priority Report</span>
                          </Button>
                        </Link>
                        <Link to={`/predicted-paper?subject=${encodeURIComponent(subj)}`} className="min-w-0">
                          <Button variant="outline" size="sm" className="w-full justify-start text-xs font-medium px-2 truncate">
                            <Sparkles className="w-3 h-3 mr-1 text-amber-500 shrink-0" />
                            <span className="truncate">Predicted Paper</span>
                          </Button>
                        </Link>
                        <Link to={`/study-planner?subject=${encodeURIComponent(subj)}`} className="min-w-0">
                          <Button variant="outline" size="sm" className="w-full justify-start text-xs font-medium px-2 truncate">
                            <Calendar className="w-3 h-3 mr-1 text-blue-500 shrink-0" />
                            <span className="truncate">Study Planner</span>
                          </Button>
                        </Link>
                        <Link to={`/question-explorer?subject=${encodeURIComponent(subj)}`} className="min-w-0">
                          <Button variant="outline" size="sm" className="w-full justify-start text-xs font-medium px-2 truncate">
                            <HelpCircle className="w-3 h-3 mr-1 text-emerald-500 shrink-0" />
                            <span className="truncate">Questions</span>
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* PRIORITY REPORTS TAB */}
            <TabsContent value="priority">
              {priorityReports.length === 0 && !loading && (
                <div className="text-center py-10 border border-slate-100 dark:border-slate-800 rounded-xl text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                  <p className="text-sm font-medium">No saved priority reports yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Open a priority report and click "Save Report" to keep it here for fast access.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {priorityReports.map((r) => {
                  const key = `report-${r.id}`;
                  return (
                    <Card key={r.id} className="p-4 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-red-50 dark:bg-red-950/40 rounded-lg text-accent shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-navy dark:text-white">{r.subject}</h4>
                          <p className="text-xs text-slate-400">
                            Saved on {new Date(r.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>

                      {/* Download and View controls */}
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <Link to={`/priority-report?subject=${encodeURIComponent(r.subject)}`}>
                          <Button variant="outline" size="sm" className="text-xs font-medium">
                            <ArrowRight className="w-3.5 h-3.5 mr-1" /> View Report
                          </Button>
                        </Link>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs"
                          disabled={downloadingId === `${key}-pdf`}
                          onClick={(e) => handleDownloadSaved(e, r.subject, 'priority', 'pdf', key)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          {downloadingId === `${key}-pdf` ? 'Downloading...' : 'PDF'}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs"
                          disabled={downloadingId === `${key}-docx`}
                          onClick={(e) => handleDownloadSaved(e, r.subject, 'priority', 'docx', key)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          {downloadingId === `${key}-docx` ? 'Downloading...' : 'Word'}
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleDeleteReport(e, r.id)}
                          className="text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 p-2"
                          title="Delete saved report"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* PREDICTED PAPERS TAB */}
            <TabsContent value="predicted">
              {predictedReports.length === 0 && !loading && (
                <div className="text-center py-10 border border-slate-100 dark:border-slate-800 rounded-xl text-slate-400">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                  <p className="text-sm font-medium">No saved predicted papers yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Generate a predicted paper and click "Save Report" to pin it here.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {predictedReports.map((r) => {
                  const key = `pred-${r.id}`;
                  return (
                    <Card key={r.id} className="p-4 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 rounded-lg text-amber-500 shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-navy dark:text-white">{r.subject}</h4>
                          <p className="text-xs text-slate-400">
                            Saved on {new Date(r.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>

                      {/* Download and View controls */}
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <Link to={`/predicted-paper?subject=${encodeURIComponent(r.subject)}`}>
                          <Button variant="outline" size="sm" className="text-xs font-medium">
                            <ArrowRight className="w-3.5 h-3.5 mr-1" /> View Paper
                          </Button>
                        </Link>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs"
                          disabled={downloadingId === `${key}-pdf`}
                          onClick={(e) => handleDownloadSaved(e, r.subject, 'predicted_paper', 'pdf', key)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          {downloadingId === `${key}-pdf` ? 'Downloading...' : 'PDF'}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs"
                          disabled={downloadingId === `${key}-docx`}
                          onClick={(e) => handleDownloadSaved(e, r.subject, 'predicted_paper', 'docx', key)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          {downloadingId === `${key}-docx` ? 'Downloading...' : 'Word'}
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleDeleteReport(e, r.id)}
                          className="text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 p-2"
                          title="Delete saved paper"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* NOTES TAB */}
            <TabsContent value="notes">
              {notes.length === 0 && !loading && (
                <div className="text-center py-10 border border-slate-100 dark:border-slate-800 rounded-xl text-slate-400">
                  <StickyNote className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                  <p className="text-sm font-medium">No revision notes added yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Add notes under individual topics inside any Priority Report.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {notes.map((n) => (
                  <Card key={n.id} className="p-4 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg text-emerald-600 shrink-0 mt-0.5">
                        <StickyNote className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            {n.subject}
                          </Badge>
                          <span className="text-xs font-semibold text-accent">• {n.topic_name}</span>
                        </div>
                        <p className="text-sm text-navy dark:text-slate-200 font-normal leading-relaxed">{n.note_text}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={`/priority-report?subject=${encodeURIComponent(n.subject)}`}>
                        <Button variant="ghost" size="sm" className="text-xs text-slate-500 hover:text-navy dark:hover:text-white">
                          View Topic
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleDeleteNote(e, n.id)}
                        className="text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 p-2"
                        title="Delete note"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </Card>

        {/* Upload History Table */}
        {papers.length > 0 && (
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <History className="w-4 h-4 text-accent" /> Uploaded Question Papers ({papers.length})
              </h2>
            </div>
            <div className="bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {papers.map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between text-sm hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition">
                    <div>
                      <span className="font-semibold text-navy dark:text-white">{p.title}</span>
                      <span className="text-slate-400 text-xs ml-2">({p.year})</span>
                    </div>
                    <Badge variant="secondary" className="text-xs font-normal">
                      {p.subject}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;