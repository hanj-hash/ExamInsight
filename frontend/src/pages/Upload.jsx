import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { UploadCloud, FileText, X, ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { uploadPaper, extractQuestions } from '../services/api';
import AppNav from '@/components/AppNav';

function Upload() {
  const [files, setFiles] = useState([]); // each: { file, year }
  const [subject, setSubject] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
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
      .map(f => ({ file: f, year: '' }));
    setFiles((prev) => [...prev, ...pdfs]);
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
      setError('Please add at least one PDF and enter a subject.');
      return;
    }
    if (files.some(f => !f.year)) {
      setError('Please enter the year for each paper.');
      return;
    }

    setError('');
    setUploading(true);

    try {
      for (const { file, year } of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', file.name.replace('.pdf', ''));
        formData.append('subject', subject.trim());
        formData.append('year', year);

        const uploadRes = await uploadPaper(formData);
        await extractQuestions(uploadRes.data.id);
      }
      window.location.href = `/priority-report?subject=${encodeURIComponent(subject.trim())}`;
    } catch (err) {
      console.error(err);
      setError('Something went wrong during upload. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-navy transition-colors">
     <AppNav />

      <div className="max-w-2xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-extrabold text-navy dark:text-white mb-2">
          Upload your papers
        </h1>
        <p className="text-slate-600 dark:text-slate-300 mb-8">
          Drop past question papers below. No login required.
        </p>

        <div className="mb-6">
          <label className="text-sm font-medium text-navy dark:text-white mb-1.5 block">
            Subject
          </label>
          <Input
            placeholder="e.g. Digital Logic"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <p className="text-xs text-slate-500 mt-1">
            All papers uploaded below should be for this subject.
          </p>
        </div>

        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition
            ${dragActive
              ? 'border-accent bg-red-50 dark:bg-red-950/20'
              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            multiple
            className="hidden"
            onChange={handleBrowse}
          />
          <UploadCloud className="w-10 h-10 mx-auto mb-3 text-slate-400" />
          <p className="text-navy dark:text-white font-medium mb-1">
            Drop your question papers here
          </p>
          <p className="text-sm text-slate-500">or click to browse files</p>
        </div>

        {files.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-medium text-navy dark:text-white mb-2">
              Selected Papers — enter the year for each
            </p>
            <div className="space-y-2">
              {files.map((item, i) => (
                <Card key={i} className="flex items-center gap-3 px-4 py-3">
                  <FileText className="w-4 h-4 text-accent shrink-0" />
                  <span className="text-sm text-navy dark:text-white truncate flex-1 min-w-0">
                    {item.file.name}
                  </span>
                  <Input
                    type="number"
                    placeholder="Year"
                    value={item.year}
                    onChange={(e) => updateYear(i, e.target.value)}
                    className="w-24 shrink-0"
                  />
                  <button onClick={() => removeFile(i)} className="text-slate-400 hover:text-accent transition shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-accent mt-4">{error}</p>
        )}

        <Button
          onClick={handleAnalyze}
          disabled={uploading}
          className="w-full mt-8 bg-accent hover:bg-red-700 text-white py-6 text-base"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Analyzing Papers...
            </>
          ) : (
            'Analyze Papers →'
          )}
        </Button>
      </div>
    </div>
  );
}

export default Upload;