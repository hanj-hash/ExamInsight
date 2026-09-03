import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Loader2, Download, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getPredictedPaper, saveReport } from '../services/api';
import { downloadPredictedPaper, triggerFileDownload } from '../services/api';
import AppNav from '@/components/AppNav';
import { useAuth } from '../context/AuthContext';

function PredictedPaper() {
  const [searchParams] = useSearchParams();
  const subject = searchParams.get('subject') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paper, setPaper] = useState(null);


  // useEffect(() => {
  //   if (!subject) return;
  //   fetchPaper();
  // }, [subject]);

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


  const [downloading, setDownloading] = useState('');

  const handleDownload = async (format) => {
    setDownloading(format);
    try {
      const blob = await downloadPredictedPaper(subject, format);
      triggerFileDownload(blob, `predicted_paper_${subject}.${format}`);
    } catch (err) {
      console.error(err);
      alert('Download failed. Please try again.');
    } finally {
      setDownloading('');
    }
  };

  const [saveStatus, setSaveStatus] = useState('');
  const { user } = useAuth(); // add this import: import { useAuth } from '../context/AuthContext';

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

  // const downloadUrl = (format) =>
  //   `http://127.0.0.1:8000/api/papers/export_predicted_paper/?subject=${encodeURIComponent(subject)}&format=${format}`;

  return (
    <div className="min-h-screen bg-white dark:bg-navy transition-colors">
      <AppNav subject={subject} />
      <div className="flex justify-end gap-2 px-8 pt-4 max-w-3xl mx-auto">
        {paper && (
          <>
            <Button variant="outline" size="sm" onClick={fetchPaper}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Regenerate
            </Button>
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
        {user && (
          <Button variant="outline" size="sm" onClick={handleSaveReport}>
            {saveStatus || 'Save Report'}
          </Button>
        )}
      </div>
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-accent" />
          <h1 className="text-2xl font-extrabold text-navy dark:text-white">
            Predicted Question Paper
          </h1>
        </div>
        <p className="text-slate-600 dark:text-slate-300 mb-8">
          Based on patterns across your uploaded {subject} papers.
        </p>

        {loading && (
          <div className="flex items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating predicted paper...
          </div>
        )}

        {error && <p className="text-accent">{error}</p>}

        {paper && (
          <Card className="p-8">
            {/* Header, styled like a real exam paper */}
            <div className="text-center mb-6 pb-6 border-b border-slate-100 dark:border-slate-800">
              <h2 className="font-bold text-lg text-navy dark:text-white">
                {paper.header.title}
              </h2>
              <p className="text-slate-600 dark:text-slate-300">{paper.header.subject}</p>
              <p className="text-sm text-slate-500 mt-2">
                Time: {paper.header.time} &nbsp;&nbsp;&nbsp; Maximum Marks: {paper.header.max_marks}
              </p>
            </div>

            {/* Part A */}
            <div className="mb-8">
              <p className="text-center font-semibold text-navy dark:text-white mb-1">Part A</p>
              <p className="text-center text-sm italic text-slate-500 mb-5">
                {paper.part_a.instructions}
              </p>
              <div className="space-y-3">
                {paper.part_a.questions.map((q) => (
                  <p key={q.question_number} className="text-sm text-slate-700 dark:text-slate-300">
                    <span className="font-medium text-navy dark:text-white">{q.question_number}.</span>{' '}
                    {q.text}
                  </p>
                ))}
              </div>
              <p className="text-right text-sm text-slate-500 mt-4">{paper.part_a.marks_summary}</p>
            </div>

            {/* Part B */}
            <div>
              <p className="text-center font-semibold text-navy dark:text-white mb-1">Part B</p>
              <p className="text-center text-sm italic text-slate-500 mb-5">
                {paper.part_b.instructions}
              </p>
              <div className="space-y-5">
                {paper.part_b.questions.map((q) => (
                  <div key={q.question_number} className="text-sm text-slate-700 dark:text-slate-300">
                    <p>
                      <span className="font-medium text-navy dark:text-white">{q.question_number}. a)</span>{' '}
                      {q.option_a_text}
                    </p>
                    <p className="text-center italic text-slate-400 my-1">OR</p>
                    <p>
                      <span className="font-medium text-navy dark:text-white">b)</span>{' '}
                      {q.option_b_text}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-right text-sm text-slate-500 mt-4">{paper.part_b.marks_summary}</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export default PredictedPaper;
