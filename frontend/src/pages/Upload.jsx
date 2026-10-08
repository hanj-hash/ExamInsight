import { useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UploadCloud, FileText, X, Loader2, Sparkles, CheckCircle2, AlertCircle, Zap } from 'lucide-react';
import { uploadPaper, extractQuestions } from '../services/api';
import AppNav from '@/components/AppNav';

function Upload() {
  const [searchParams] = useSearchParams();
  const [files, setFiles] = useState([]);
  const [subject, setSubject] = useState(searchParams.get('subject') || '');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0, name: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const addFiles = (fileList) => {
    const pdfs = Array.from(fileList)
      .filter(f => f.type === 'application/pdf')
      .map(f => ({ file: f, year: new Date().getFullYear().toString() }));
    setFiles((prev) => [...prev, ...pdfs]);
    setError('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    addFiles(e.dataTransfer.files);
  };

  const handleBrowse = (e) => {
    addFiles(e.target.files);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const updateYear = (index, value) => {
    setFiles((prev) => prev.map((f, i) => i === index ? { ...f, year: value } : f));
  };

  const handleAnalyze = async () => {
    if (files.length === 0 || !subject) {
      setError('Please add at least one PDF and enter a subject name.');
      return;
    }
    if (files.some(f => !f.year)) {
      setError('Please enter the year for each paper.');
      return;
    }

    setError('');
    setUploading(true);
    setUploadProgress({ current: 0, total: files.length, name: '' });

    try {
      for (let i = 0; i < files.length; i++) {
        const { file, year } = files[i];
        setUploadProgress({ current: i + 1, total: files.length, name: file.name });

        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', file.name.replace('.pdf', ''));
        formData.append('subject', subject.trim());
        formData.append('year', year);

        const uploadRes = await uploadPaper(formData);
        await extractQuestions(uploadRes.data.id);
      }
      setSuccess(true);
      setTimeout(() => {
        window.location.href = `/priority-report?subject=${encodeURIComponent(subject.trim())}`;
      }, 1200);
    } catch (err) {
      console.error(err);
      const msg = err?.response?.data?.error || 'Something went wrong during upload. Please try again.';
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 10 }, (_, i) => currentYear - i);

  return (
    <div className="min-h-screen text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 50%, #0a0f1e 100%)' }}>
      <AppNav />

      {/* Ambient background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="orb-animate absolute top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
             style={{ background: 'radial-gradient(circle, rgba(225,29,72,0.15) 0%, transparent 70%)' }} />
        <div className="orb-animate-slow absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full blur-3xl"
             style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 70%)' }} />
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.04) 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-12 pt-28">

        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #e11d48, #7c3aed)' }}>
              <UploadCloud className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-rose-400 tracking-wide uppercase">Upload</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tight">
            Analyze Your Papers
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            Upload past question papers and get a ranked priority study guide, repeated questions, and a predicted paper — instantly.
          </p>
        </div>

        {/* Subject input */}
        <div className="mb-6 rounded-2xl p-5 border"
             style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }}>
          <label className="text-sm font-semibold text-slate-300 mb-2 block flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-rose-500/20 text-rose-400 text-xs flex items-center justify-center font-bold">1</span>
            Subject Name
          </label>
          <input
            type="text"
            placeholder="e.g. Personality Psychology, Digital Logic, Algorithms..."
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-white placeholder-slate-500 text-sm font-medium outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
            onFocus={(e) => e.target.style.borderColor = 'rgba(225,29,72,0.5)'}
            onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
          />
          <p className="text-xs text-slate-500 mt-2">All uploaded papers will be grouped under this subject.</p>
        </div>

        {/* Drop Zone */}
        <div className="mb-6 rounded-2xl p-5 border"
             style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }}>
          <label className="text-sm font-semibold text-slate-300 mb-3 block flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-rose-500/20 text-rose-400 text-xs flex items-center justify-center font-bold">2</span>
            Upload Question Papers (PDF)
          </label>

          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
              dragActive ? 'drag-active' : ''
            }`}
            style={{
              borderColor: dragActive ? 'rgba(225,29,72,0.7)' : 'rgba(255,255,255,0.12)',
              background: dragActive ? 'rgba(225,29,72,0.06)' : 'rgba(255,255,255,0.02)',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              multiple
              className="hidden"
              onChange={handleBrowse}
            />
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-1"
                   style={{ background: dragActive ? 'rgba(225,29,72,0.15)' : 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <UploadCloud className={`w-7 h-7 transition-colors ${dragActive ? 'text-rose-400' : 'text-slate-400'}`} />
              </div>
              <div>
                <p className="text-white font-semibold text-sm mb-1">
                  {dragActive ? 'Drop files here!' : 'Drop your PDF question papers here'}
                </p>
                <p className="text-slate-500 text-xs">or <span className="text-rose-400 font-medium underline underline-offset-2 cursor-pointer">browse files</span> · PDF only · Multiple files supported</p>
              </div>
            </div>
          </div>
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="mb-6 rounded-2xl p-5 border"
               style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }}>
            <label className="text-sm font-semibold text-slate-300 mb-3 block flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-rose-500/20 text-rose-400 text-xs flex items-center justify-center font-bold">3</span>
              Set Year for Each Paper
            </label>
            <div className="space-y-2">
              {files.map((item, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl"
                     style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <FileText className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="text-sm text-slate-200 truncate flex-1 min-w-0">{item.file.name}</span>
                  <select
                    value={item.year}
                    onChange={(e) => updateYear(i, e.target.value)}
                    className="w-24 shrink-0 text-xs font-semibold text-white rounded-lg px-2 py-2 outline-none cursor-pointer"
                    style={{ background: 'rgba(225,29,72,0.15)', border: '1px solid rgba(225,29,72,0.3)', color: '#fca5a5' }}
                  >
                    {yearOptions.map(y => (
                      <option key={y} value={y} style={{ background: '#0a0f1e', color: 'white' }}>{y}</option>
                    ))}
                  </select>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                    className="text-slate-500 hover:text-rose-400 transition shrink-0 p-1 rounded-lg hover:bg-rose-400/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 px-4 py-3 rounded-xl mb-4"
               style={{ background: 'rgba(225,29,72,0.08)', border: '1px solid rgba(225,29,72,0.25)' }}>
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-300">{error}</p>
          </div>
        )}

        {/* Success message */}
        {success && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-4"
               style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <p className="text-sm text-emerald-300">Papers analyzed! Redirecting to your Priority Report...</p>
          </div>
        )}

        {/* Upload progress */}
        {uploading && uploadProgress.total > 0 && (
          <div className="mb-4 px-4 py-3 rounded-xl"
               style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-slate-400">Processing {uploadProgress.current} / {uploadProgress.total}</span>
              <span className="text-xs text-rose-400 font-medium">{Math.round((uploadProgress.current / uploadProgress.total) * 100)}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${(uploadProgress.current / uploadProgress.total) * 100}%`,
                  background: 'linear-gradient(90deg, #e11d48, #7c3aed)'
                }}
              />
            </div>
            {uploadProgress.name && (
              <p className="text-xs text-slate-500 mt-1.5 truncate">{uploadProgress.name}</p>
            )}
          </div>
        )}

        {/* Analyze Button */}
        <button
          onClick={handleAnalyze}
          disabled={uploading || success}
          className="w-full py-4 rounded-2xl font-bold text-base text-white relative overflow-hidden transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          style={{
            background: 'linear-gradient(135deg, #e11d48 0%, #be123c 50%, #9f1239 100%)',
            boxShadow: '0 8px 32px rgba(225, 29, 72, 0.35), 0 2px 8px rgba(0,0,0,0.3)',
          }}
          onMouseEnter={(e) => !uploading && !success && (e.currentTarget.style.transform = 'translateY(-1px)', e.currentTarget.style.boxShadow = '0 12px 40px rgba(225, 29, 72, 0.45), 0 4px 12px rgba(0,0,0,0.3)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = '', e.currentTarget.style.boxShadow = '0 8px 32px rgba(225, 29, 72, 0.35), 0 2px 8px rgba(0,0,0,0.3)')}
        >
          {uploading ? (
            <span className="flex items-center justify-center gap-2.5">
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing Papers...
            </span>
          ) : success ? (
            <span className="flex items-center justify-center gap-2.5">
              <CheckCircle2 className="w-4 h-4" />
              Done! Redirecting...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2.5">
              <Zap className="w-4 h-4" />
              Analyze {files.length > 0 ? `${files.length} Paper${files.length > 1 ? 's' : ''}` : 'Papers'} →
            </span>
          )}
          {/* Shimmer effect */}
          {!uploading && !success && (
            <div className="absolute inset-0 shimmer rounded-2xl pointer-events-none" />
          )}
        </button>

        {/* Info footer */}
        <div className="mt-6 flex items-center justify-center gap-6 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            AI-Powered Analysis
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            No login required
          </span>
          <span className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Instant Results
          </span>
        </div>
      </div>
    </div>
  );
}

export default Upload;