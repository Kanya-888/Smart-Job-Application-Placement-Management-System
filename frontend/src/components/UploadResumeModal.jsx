import { useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function UploadResumeModal({ isOpen, onClose, onUploaded }) {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please select a PDF file (.pdf).');
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      toast.error('Resume must not exceed 2 MB.');
      return;
    }
    setFile(selected);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Choose a PDF resume first.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    try {
      const { data } = await api.post('/profile/resume/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Resume uploaded successfully!');
      setFile(null);
      if (onUploaded) onUploaded(data.profile);
      onClose();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload resume.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">Upload PDF Resume</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleUpload} className="space-y-4">
          <label className="block border-2 border-dashed border-[#6D4AFF]/35 hover:border-[#6D4AFF] bg-[#F8F6FF] rounded-2xl p-6 text-center cursor-pointer transition">
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-[#6D4AFF]/10 text-[#6D4AFF] flex items-center justify-center mx-auto mb-3">
              {file ? <FileText className="w-6 h-6" /> : <Upload className="w-6 h-6" />}
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {file ? file.name : 'Click to choose your PDF resume'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {file ? `${(file.size / 1024).toFixed(0)} KB` : 'PDF only • Maximum size 2 MB'}
            </p>
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!file || uploading}
              className="px-5 py-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {uploading ? 'Uploading...' : 'Upload Resume'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
