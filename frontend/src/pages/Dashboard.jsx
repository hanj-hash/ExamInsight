import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus, FileText, Sparkles, StickyNote, History, Trash2, Download,
  BookOpen, Calendar, HelpCircle, ArrowRight, Eye, Pencil, X,
  Clock, Award, Layers, CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../context/AuthContext';
import AmbientBackground from '../components/AmbientBackground';
import {
  getSavedReports, getMyPapers, getNotes, deleteSavedReport, deleteNote,
  downloadPriorityReport, downloadPredictedPaper, triggerFileDownload, parseBlobError,
  deleteSubject, renameSubject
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
  const [activeTab, setActiveTab] = useState('subjects');

  // Preview Modal State for Saved Reports
  const [previewReport, setPreviewReport] = useState(null);

  // Subject Editing & Deleting State
  const [editingSubject, setEditingSubject] = useState(null);
  const [newSubjectTitle, setNewSubjectTitle] = useState('');
  const [deletingSubject, setDeletingSubject] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate('/');
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const [reportsRes, papersRes, notesRes] = await Promise.all([
        getSavedReports(), getMyPapers(), getNotes()
      ]);
      setReports(reportsRes.data || []);
      setPapers(papersRes.data || []);
      setNotes(notesRes.data || []);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSubjectAction = async () => {
    if (!deletingSubject) return;
    setActionLoading(true);
    try {
      await deleteSubject(deletingSubject);
      setPapers((prev) => prev.filter((p) => p.subject !== deletingSubject));
      setReports((prev) => prev.filter((r) => r.subject !== deletingSubject));
      setNotes((prev) => prev.filter((n) => n.subject !== deletingSubject));
      setDeletingSubject(null);
    } catch (err) {
      console.error(err);
      alert('Failed to delete subject.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRenameSubjectAction = async (e) => {
    e.preventDefault();
    if (!newSubjectTitle.trim() || newSubjectTitle.trim() === editingSubject) {
      setEditingSubject(null);
      return;
    }
    setActionLoading(true);
    try {
      const cleanNew = newSubjectTitle.trim();
      await renameSubject(editingSubject, cleanNew);
      setPapers((prev) => prev.map((p) => p.subject === editingSubject ? { ...p, subject: cleanNew } : p));
      setReports((prev) => prev.map((r) => r.subject === editingSubject ? { ...r, subject: cleanNew } : r));
      setNotes((prev) => prev.map((n) => n.subject === editingSubject ? { ...n, subject: cleanNew } : n));
      setEditingSubject(null);
    } catch (err) {
      console.error(err);
      alert('Failed to rename subject.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteReport = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await deleteSavedReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      if (previewReport && previewReport.id === id) {
        setPreviewReport(null);
      }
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

  const statCard = (label, count, icon, targetTab, sub) => (
    <Card
      onClick={() => setActiveTab(targetTab)}
      className="p-5 border border-slate-800 bg-slate-900/80 hover:bg-slate-800/80 hover:border-slate-700 shadow-xl rounded-2xl cursor-pointer transition-all flex items-center justify-between group"
    >
      <div>
        <p className="text-3xl font-extrabold text-white tracking-tight group-hover:text-rose-400 transition-colors">
          {count}
        </p>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
          {label}
        </p>
        {sub && <p className="text-[11px] text-slate-500 mt-1">{sub}</p>}
      </div>
      <div className="p-3 bg-rose-500/10 rounded-xl text-rose-400 border border-rose-500/20 group-hover:scale-110 transition-transform">
        {icon}
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 transition-colors pb-16">
      <AppNav />
      <AmbientBackground />

      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-24">
        {/* Header Hero Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-slate-900/90 text-white p-8 rounded-3xl shadow-2xl border border-slate-800/90 backdrop-blur-xl">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-rose-500/10 text-rose-400 border-rose-500/20 px-2.5 py-0.5 text-xs font-medium">
                Student Workspace
              </Badge>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white mb-2">
              Welcome back, {user?.username} 👋
            </h1>
            <p className="text-slate-400 text-sm max-w-xl">
              Track your subject readiness, explore high-priority exam topics, and access your generated study materials.
            </p>
          </div>
          <Link to="/upload">
            <Button size="lg" className="bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-lg shadow-rose-600/20 rounded-xl shrink-0">
              <Plus className="w-5 h-5 mr-2" />
              Analyze New Papers
            </Button>
          </Link>
        </div>

        {/* Quick Stats Grid - Interactive */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCard('Active Subjects', subjects.length, <BookOpen className="w-6 h-6" />, 'subjects', 'Click to view hub')}
          {statCard('Priority Reports', priorityReports.length, <FileText className="w-6 h-6" />, 'priority', 'Click to view')}
          {statCard('Predicted Papers', predictedReports.length, <Sparkles className="w-6 h-6" />, 'predicted', 'Click to view')}
          {statCard('Study Notes', notes.length, <StickyNote className="w-6 h-6" />, 'notes', 'Click to open')}
        </div>

        {/* Main Content Tabs */}
        <Card className="p-6 border border-slate-800 bg-slate-900/80 shadow-2xl rounded-3xl backdrop-blur-xl">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            {/* Centered Navbar Component with all 4 viewable categories */}
            <div className="flex justify-center w-full mb-6">
              <TabsList className="bg-slate-950 p-1 border border-slate-800 rounded-xl flex flex-wrap gap-1">
                <TabsTrigger
                  value="subjects"
                  className="px-4 py-2 text-xs font-semibold rounded-lg data-[state=active]:bg-rose-500 data-[state=active]:text-white text-slate-300"
                >
                  <BookOpen className="w-3.5 h-3.5 mr-1.5 inline" /> Subjects ({subjects.length})
                </TabsTrigger>
                <TabsTrigger
                  value="priority"
                  className="px-4 py-2 text-xs font-semibold rounded-lg data-[state=active]:bg-rose-500 data-[state=active]:text-white text-slate-300"
                >
                  <FileText className="w-3.5 h-3.5 mr-1.5 inline" /> Priority Reports ({priorityReports.length})
                </TabsTrigger>
                <TabsTrigger
                  value="predicted"
                  className="px-4 py-2 text-xs font-semibold rounded-lg data-[state=active]:bg-rose-500 data-[state=active]:text-white text-slate-300"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5 inline" /> Predicted Papers ({predictedReports.length})
                </TabsTrigger>
                <TabsTrigger
                  value="notes"
                  className="px-4 py-2 text-xs font-semibold rounded-lg data-[state=active]:bg-rose-500 data-[state=active]:text-white text-slate-300"
                >
                  <StickyNote className="w-3.5 h-3.5 mr-1.5 inline" /> Study Notes ({notes.length})
                </TabsTrigger>
              </TabsList>
            </div>

            {/* SUBJECTS TAB */}
            <TabsContent value="subjects">
              {subjects.length === 0 && !loading && (
                <div className="text-center py-12 border-2 border-dashed border-slate-850 rounded-2xl">
                  <BookOpen className="w-10 h-10 mx-auto text-slate-500 mb-3" />
                  <h3 className="font-bold text-white text-base">No subjects analyzed yet</h3>
                  <p className="text-sm text-slate-400 max-w-sm mx-auto mb-4">
                    Upload your past exam question papers to unlock priority rankings and AI predictions.
                  </p>
                  <Link to="/upload">
                    <Button size="sm" className="bg-rose-600 hover:bg-rose-500 text-white">
                      Upload Papers Now
                    </Button>
                  </Link>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjects.map((subj) => {
                  const subjectPapersCount = papers.filter((p) => p.subject === subj).length;
                  return (
                    <Card key={subj} className="p-5 border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition flex flex-col justify-between rounded-2xl">
                      <div>
                        {/* Subject Title & Management Controls */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <h3 className="font-extrabold text-lg text-white truncate">{subj}</h3>
                            <button
                              onClick={() => { setEditingSubject(subj); setNewSubjectTitle(subj); }}
                              className="text-slate-400 hover:text-white p-1 rounded-md transition shrink-0"
                              title="Rename subject"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant="outline" className="text-xs border-slate-700 text-slate-300">
                              {subjectPapersCount} Paper{subjectPapersCount !== 1 ? 's' : ''}
                            </Badge>
                            <button
                              onClick={() => setDeletingSubject(subj)}
                              className="text-slate-400 hover:text-red-400 p-1 rounded-md transition"
                              title="Delete subject"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 mb-4">
                          <p className="text-xs text-slate-400">
                            Instant AI analysis for priority topics and predictions.
                          </p>
                          <Link to={`/upload?subject=${encodeURIComponent(subj)}`}>
                            <Button variant="ghost" size="sm" className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs font-bold px-2 py-1 h-auto shrink-0">
                              <Plus className="w-3 h-3 mr-1" /> Add Paper
                            </Button>
                          </Link>
                        </div>
                      </div>

                      {/* Subject Quick Actions */}
                      <div className="grid grid-cols-2 gap-2.5 pt-3.5 border-t border-slate-800">
                        <Link to={`/priority-report?subject=${encodeURIComponent(subj)}`} className="min-w-0 flex">
                          <Button variant="outline" size="sm" className="w-full justify-center items-center text-xs font-semibold px-2 py-2.5 rounded-lg border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white transition-colors">
                            <FileText className="w-3.5 h-3.5 mr-1.5 text-rose-400 shrink-0" />
                            <span className="truncate">Priority Report</span>
                          </Button>
                        </Link>
                        <Link to={`/predicted-paper?subject=${encodeURIComponent(subj)}`} className="min-w-0 flex">
                          <Button variant="outline" size="sm" className="w-full justify-center items-center text-xs font-semibold px-2 py-2.5 rounded-lg border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white transition-colors">
                            <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-400 shrink-0" />
                            <span className="truncate">Predicted Paper</span>
                          </Button>
                        </Link>
                        <Link to={`/study-planner?subject=${encodeURIComponent(subj)}`} className="min-w-0 flex">
                          <Button variant="outline" size="sm" className="w-full justify-center items-center text-xs font-semibold px-2 py-2.5 rounded-lg border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white transition-colors">
                            <Calendar className="w-3.5 h-3.5 mr-1.5 text-blue-400 shrink-0" />
                            <span className="truncate">Study Planner</span>
                          </Button>
                        </Link>
                        <Link to={`/question-explorer?subject=${encodeURIComponent(subj)}`} className="min-w-0 flex">
                          <Button variant="outline" size="sm" className="w-full justify-center items-center text-xs font-semibold px-2 py-2.5 rounded-lg border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white transition-colors">
                            <HelpCircle className="w-3.5 h-3.5 mr-1.5 text-emerald-400 shrink-0" />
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
                <div className="text-center py-10 border border-slate-800 rounded-xl text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                  <p className="text-sm font-medium text-slate-300">No saved priority reports yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Open a priority report and click &quot;Save Report&quot; to keep it here for fast access.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {priorityReports.map((r) => {
                  const key = `report-${r.id}`;
                  return (
                    <Card key={r.id} className="p-4 border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-white">{r.subject}</h4>
                          <p className="text-xs text-slate-400">
                            Saved on {new Date(r.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>

                      {/* Download and View controls */}
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {/* Quick View Modal Trigger */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewReport(r)}
                          className="text-xs font-medium border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1.5 text-rose-400" /> Quick View
                        </Button>

                        {/* Open Full Interactive Page */}
                        <Link to={`/priority-report?subject=${encodeURIComponent(r.subject)}`}>
                          <Button variant="outline" size="sm" className="text-xs font-medium border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white">
                            <ArrowRight className="w-3.5 h-3.5 mr-1" /> Open Report
                          </Button>
                        </Link>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                          disabled={downloadingId === `${key}-pdf`}
                          onClick={(e) => handleDownloadSaved(e, r.subject, 'priority', 'pdf', key)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          {downloadingId === `${key}-pdf` ? 'Downloading...' : 'PDF'}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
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
                          className="text-slate-400 hover:text-red-400 hover:bg-red-500/10 p-2"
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
                <div className="text-center py-10 border border-slate-800 rounded-xl text-slate-400">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                  <p className="text-sm font-medium text-slate-300">No saved predicted papers yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Generate a predicted paper and click &quot;Save Report&quot; to pin it here.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {predictedReports.map((r) => {
                  const key = `pred-${r.id}`;
                  return (
                    <Card key={r.id} className="p-4 border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400 shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-white">{r.subject}</h4>
                          <p className="text-xs text-slate-400">
                            Saved on {new Date(r.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>

                      {/* Download and View controls */}
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {/* Quick View Modal Trigger */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewReport(r)}
                          className="text-xs font-medium border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1.5 text-amber-400" /> Quick View
                        </Button>

                        {/* Open Full Interactive Page */}
                        <Link to={`/predicted-paper?subject=${encodeURIComponent(r.subject)}`}>
                          <Button variant="outline" size="sm" className="text-xs font-medium border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white">
                            <ArrowRight className="w-3.5 h-3.5 mr-1" /> Open Paper
                          </Button>
                        </Link>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                          disabled={downloadingId === `${key}-pdf`}
                          onClick={(e) => handleDownloadSaved(e, r.subject, 'predicted_paper', 'pdf', key)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          {downloadingId === `${key}-pdf` ? 'Downloading...' : 'PDF'}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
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
                          className="text-slate-400 hover:text-red-400 hover:bg-red-500/10 p-2"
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
                <div className="text-center py-10 border border-slate-800 rounded-xl text-slate-400">
                  <StickyNote className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                  <p className="text-sm font-medium text-slate-300">No revision notes added yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Add notes under individual topics inside any Priority Report.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {notes.map((n) => (
                  <Card key={n.id} className="p-4 border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition flex items-start justify-between gap-4 rounded-xl">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 shrink-0 mt-0.5">
                        <StickyNote className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-[11px] font-semibold border-slate-700 text-slate-300">
                            {n.subject}
                          </Badge>
                          <span className="text-xs font-semibold text-rose-400">• {n.topic_name}</span>
                        </div>
                        <p className="text-sm text-slate-200 font-normal leading-relaxed">{n.note_text}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={`/priority-report?subject=${encodeURIComponent(n.subject)}`}>
                        <Button variant="ghost" size="sm" className="text-xs text-slate-400 hover:text-white hover:bg-slate-800">
                          View Topic
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleDeleteNote(e, n.id)}
                        className="text-slate-400 hover:text-red-400 hover:bg-red-500/10 p-2"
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
          <div className="mt-8 pt-6 border-t border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <History className="w-4 h-4 text-rose-500" /> Uploaded Question Papers ({papers.length})
              </h2>
            </div>
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="divide-y divide-slate-800">
                {papers.map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between text-sm hover:bg-slate-800/40 transition">
                    <div>
                      <span className="font-semibold text-white">{p.title}</span>
                      <span className="text-slate-400 text-xs ml-2">({p.year})</span>
                    </div>
                    <Badge variant="secondary" className="text-xs font-normal bg-slate-800 text-slate-300 border border-slate-700">
                      {p.subject}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* QUICK VIEW PREVIEW MODAL FOR SAVED REPORTS */}
      {previewReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md px-4 p-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden relative">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl border ${
                  previewReport.report_type === 'priority'
                    ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                }`}>
                  {previewReport.report_type === 'priority' ? <FileText className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {previewReport.subject}
                    <Badge variant="outline" className="text-[10px] tracking-wider uppercase border-slate-700 text-slate-300">
                      {previewReport.report_type === 'priority' ? 'Priority Report' : 'Predicted Paper'}
                    </Badge>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Saved Snapshot • {new Date(previewReport.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewReport(null)}
                className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-200">
              {/* PRIORITY REPORT PREVIEW */}
              {previewReport.report_type === 'priority' && (
                <div>
                  {(() => {
                    const data = previewReport.report_data || {};
                    const topics = data.priority_ranked_topics || data.ranked_topics || [];
                    return (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-xs text-slate-400">
                          <span>Total Topics: <strong className="text-white">{topics.length}</strong></span>
                          <span>Total Questions: <strong className="text-white">{data.total_questions || 'N/A'}</strong></span>
                        </div>

                        <div className="space-y-3">
                          {topics.map((t, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl border border-slate-800/80 bg-slate-950/40 flex items-center justify-between"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-sm text-white">{t.topic_name}</span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                                    t.priority_label === 'HIGH'
                                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                      : t.priority_label === 'MEDIUM'
                                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  }`}>
                                    {t.priority_label || 'MEDIUM'}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-400">
                                  {t.total_questions || (t.questions ? t.questions.length : 0)} question{(t.total_questions || (t.questions ? t.questions.length : 0)) !== 1 ? 's' : ''} across past exams
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-lg font-black text-rose-400">{Math.round(t.priority_score || 0)}</span>
                                <span className="text-[10px] text-slate-500 block font-medium">Score / 100</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* PREDICTED PAPER PREVIEW */}
              {previewReport.report_type === 'predicted_paper' && (
                <div>
                  {(() => {
                    const data = previewReport.report_data?.predicted_paper || previewReport.report_data || {};
                    const header = data.header || {};
                    const sections = data.sections || [];
                    return (
                      <div className="space-y-6">
                        <div className="text-center pb-4 border-b border-slate-800">
                          <h4 className="font-bold text-white text-base uppercase tracking-wide">
                            {header.title || 'PREDICTED QUESTION PAPER'}
                          </h4>
                          <p className="text-xs text-slate-400 mt-1 uppercase">
                            {header.subject || previewReport.subject} • Time: {header.time || '3 Hours'} • Max Marks: {header.max_marks || data.total_marks || '75'}
                          </p>
                        </div>

                        {sections.length > 0 ? (
                          sections.map((sec, sIdx) => (
                            <div key={sIdx} className="space-y-3">
                              <div className="border-b border-slate-800 pb-1 flex items-center justify-between">
                                <h5 className="font-bold text-xs uppercase tracking-wider text-amber-400">
                                  {sec.name}
                                </h5>
                                {sec.marks_summary && (
                                  <span className="text-[11px] text-slate-400 italic">{sec.marks_summary}</span>
                                )}
                              </div>
                              {sec.instructions && (
                                <p className="text-xs italic text-slate-400">{sec.instructions}</p>
                              )}
                              <div className="space-y-2 pt-1">
                                {sec.questions?.map((q, qIdx) => (
                                  <div key={qIdx} className="text-xs text-slate-300 pl-2 border-l border-slate-800">
                                    {q.option_a_text && q.option_b_text ? (
                                      <div>
                                        <p><strong className="text-white">Q{q.question_number}. a)</strong> {q.option_a_text}</p>
                                        <p className="text-[10px] italic text-slate-400 py-0.5 text-center font-bold">OR</p>
                                        <p><strong className="text-white">b)</strong> {q.option_b_text}</p>
                                      </div>
                                    ) : (
                                      <p><strong className="text-white">Q{q.question_number || qIdx + 1}.</strong> {q.text}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-slate-400 text-center py-4">
                            Paper structure details saved. Open full paper view to interact.
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewReport(null)}
                className="border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-850"
              >
                Close Preview
              </Button>
              <Link
                to={
                  previewReport.report_type === 'priority'
                    ? `/priority-report?subject=${encodeURIComponent(previewReport.subject)}`
                    : `/predicted-paper?subject=${encodeURIComponent(previewReport.subject)}`
                }
              >
                <Button size="sm" className="bg-rose-600 hover:bg-rose-500 text-white font-semibold">
                  <ArrowRight className="w-3.5 h-3.5 mr-1.5" />
                  Open Full Interactive {previewReport.report_type === 'priority' ? 'Report' : 'Paper'}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* RENAME SUBJECT MODAL */}
      {editingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-slate-900 rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-slate-800 relative">
            <button
              onClick={() => setEditingSubject(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-1">Rename Subject</h3>
            <p className="text-xs text-slate-400 mb-4">
              Enter a new title for <strong>{editingSubject}</strong> across all your papers and reports.
            </p>
            <form onSubmit={handleRenameSubjectAction} className="space-y-4">
              <Input
                value={newSubjectTitle}
                onChange={(e) => setNewSubjectTitle(e.target.value)}
                placeholder="New Subject Title"
                className="bg-slate-950 border-slate-800 text-white"
                required
                autoFocus
              />
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1 border-slate-800 bg-slate-900 text-slate-300" onClick={() => setEditingSubject(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={actionLoading} className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold">
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SUBJECT CONFIRMATION MODAL */}
      {deletingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-slate-900 rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-slate-800 relative">
            <button
              onClick={() => setDeletingSubject(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 w-fit mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">Delete Subject?</h3>
            <p className="text-xs text-slate-400 mb-6">
              Are you sure you want to delete <strong>{deletingSubject}</strong>? This will permanently remove all question papers, saved reports, and notes for this subject.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 border-slate-800 bg-slate-900 text-slate-300" onClick={() => setDeletingSubject(null)}>
                Cancel
              </Button>
              <Button
                disabled={actionLoading}
                onClick={handleDeleteSubjectAction}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold"
              >
                {actionLoading ? 'Deleting...' : 'Yes, Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
