import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Loader2, Download, RefreshCw, Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getPredictedPaper, saveReport, downloadPredictedPaper, triggerFileDownload, parseBlobError } from '../services/api';
import AppNav from '@/components/AppNav';
import AmbientBackground from '@/components/AmbientBackground';
import { useAuth } from '../context/AuthContext';

function PredictedPaper() {
  const [searchParams] = useSearchParams();
  const subject = searchParams.get('subject') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paper, setPaper] = useState(null);
  const [downloading, setDownloading] = useState('');
  const [saveStatus, setSaveStatus] = useState('');

  const { user } = useAuth();

  const fetchPaper = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getPredictedPaper(subject);
      setPaper(res.data.predicted_paper);
    } catch (err) {
      console.error(err);
      setError('Could not generate a predicted paper for this subject.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!subject) return;
    fetchPaper();
  }, [subject]);

  const handleDownload = async (format) => {
    setDownloading(format);
    try {
      const blob = await downloadPredictedPaper(subject, format);
      if (blob) {
        triggerFileDownload(blob, `predicted_paper_${subject.replace(/\s+/g, '_')}.${format}`);
      }
    } catch (err) {
      console.error(err);
      const msg = await parseBlobError(err);
      alert(`Download failed: ${msg}`);
    } finally {
      setDownloading('');
    }
  };

  const handleSaveReport = async () => {
    setSaveStatus('Saving...');
    try {
      await saveReport(subject, 'predicted_paper', { predicted_paper: paper });
      setSaveStatus('Saved!');
      setTimeout(() => setSaveStatus(''), 2000);
    } catch {
      setSaveStatus('Failed to save.');
    }
  };

  // Support dynamic N-sections (Part A, Part B, Part C, etc.) or legacy fallback
  const getRenderableSections = () => {
    if (!paper) return [];
    if (paper.sections && paper.sections.length > 0) {
      return paper.sections;
    }
    const legacy = [];
    if (paper.part_a) {
      legacy.push({
        name: 'Part A',
        instructions: paper.part_a.instructions,
        marks_summary: paper.part_a.marks_summary,
        questions: paper.part_a.questions
      });
    }
    if (paper.part_b) {
      legacy.push({
        name: 'Part B',
        instructions: paper.part_b.instructions,
        marks_summary: paper.part_b.marks_summary,
        questions: paper.part_b.questions
      });
    }
    return legacy;
  };

  const sections = getRenderableSections();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 transition-colors pb-16 selection:bg-rose-500 selection:text-white">
      <AppNav subject={subject} />
      <AmbientBackground />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 pt-24">
        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-end gap-2 mb-6">
          {paper && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchPaper}
                disabled={loading}
                className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin text-rose-400' : ''}`} />
                Regenerate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownload('pdf')}
                disabled={downloading === 'pdf'}
                className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                {downloading === 'pdf' ? 'Downloading...' : 'PDF'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownload('docx')}
                disabled={downloading === 'docx'}
                className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                {downloading === 'docx' ? 'Downloading...' : 'Word'}
              </Button>
            </>
          )}
          {user && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveReport}
              className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
            >
              <Bookmark className="w-3.5 h-3.5 mr-1.5" />
              {saveStatus || 'Save Report'}
            </Button>
          )}
        </div>

        {/* Page Title */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-rose-500" />
            <h1 className="text-2xl font-extrabold text-white">
              Predicted Question Paper
            </h1>
          </div>
          <p className="text-sm text-slate-400">
            Based on patterns across your uploaded {subject} papers.
          </p>
        </div>

        {loading && (
          <div className="flex items-center gap-2 text-slate-400 py-12 justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-rose-500" />
            <span>Generating predicted paper...</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-900/60 text-rose-300 text-sm mb-6">
            {error}
          </div>
        )}

        {/* Real Question Paper Card */}
        {paper && (
          <Card className="p-6 sm:p-10 bg-slate-900/90 border-slate-800 backdrop-blur-xl shadow-2xl rounded-2xl">
            {/* Header styled like a real exam paper */}
            <div className="text-center mb-8 pb-6 border-b border-slate-800">
              <h2 className="font-bold text-lg text-white uppercase tracking-wide">
                {paper.header?.title || 'PREDICTED QUESTION PAPER'}
              </h2>
              <p className="text-sm text-slate-300 mt-1 uppercase font-medium">
                {paper.header?.subject || subject}
              </p>
              <p className="text-xs text-slate-400 mt-2 font-medium">
                Time: {paper.header?.time || '3 Hours'} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Maximum Marks: {paper.header?.max_marks}
              </p>
            </div>

            {/* Dynamic Sections (Part A, Part B, Part C, etc.) */}
            <div className="space-y-8">
              {sections.map((sec, secIdx) => (
                <div key={secIdx} className="space-y-4">
                  <div className="text-center">
                    <p className="font-semibold text-white uppercase tracking-wider text-sm">
                      {sec.name}
                    </p>
                    {sec.instructions && (
                      <p className="text-xs italic text-slate-400 mt-1">
                        {sec.instructions}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3.5 pt-2">
                    {sec.questions.map((q) => {
                      if (q.option_a_text && q.option_b_text) {
                        return (
                          <div key={q.question_number} className="text-sm text-slate-200">
                            <p className="leading-relaxed">
                              <span className="font-semibold text-white mr-2">
                                {q.question_number}. a)
                              </span>
                              {q.option_a_text}
                            </p>
                            <p className="text-center italic text-slate-400 my-1 text-xs font-bold tracking-wider">
                              OR
                            </p>
                            <p className="leading-relaxed pl-6">
                              <span className="font-semibold text-white mr-2">
                                b)
                              </span>
                              {q.option_b_text}
                            </p>
                          </div>
                        );
                      }

                      return (
                        <p key={q.question_number} className="text-sm text-slate-200 leading-relaxed">
                          <span className="font-semibold text-white mr-2">
                            {q.question_number}.
                          </span>
                          {q.text}
                        </p>
                      );
                    })}
                  </div>

                  {sec.marks_summary && (
                    <p className="text-right text-xs italic text-slate-400 pt-2 border-b border-slate-800/60 pb-4">
                      {sec.marks_summary}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export default PredictedPaper;