import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileText, Save, Sparkles, Upload } from 'lucide-react';
import ResumeStrengthRing from '../components/ResumeStrengthRing';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function ProfilePage() {
  const toast = useToast();
  const { refreshUser } = useAuth();

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    college: '',
    department: '',
    cgpa: '',
    graduation_year: '',
    skills: '',
    summary: '',
    experience: '',
    education: '',
  });
  const [resumeInfo, setResumeInfo] = useState({ url: null, name: null });
  const [strength, setStrength] = useState({ overall_score: 0, breakdown: [], tips: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadProfileAndStrength = useCallback(async () => {
    setLoading(true);
    try {
      const [profRes, strRes] = await Promise.all([
        api.get('/profile/'),
        api.get('/dashboard/resume-strength/'),
      ]);
      const p = profRes.data;
      setForm({
        full_name: p.full_name || '',
        phone: p.phone || '',
        college: p.college || '',
        department: p.department || '',
        cgpa: p.cgpa ?? '',
        graduation_year: p.graduation_year ?? '',
        skills: p.skills || '',
        summary: p.summary || '',
        experience: p.experience || '',
        education: p.education || '',
      });
      setResumeInfo({ url: p.resume_url, name: p.resume_name });
      setStrength(strRes.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProfileAndStrength();
  }, [loadProfileAndStrength]);

  useEffect(() => {
    const handler = () => loadProfileAndStrength();
    window.addEventListener('jobflow:profile-updated', handler);
    return () => window.removeEventListener('jobflow:profile-updated', handler);
  }, [loadProfileAndStrength]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        cgpa: form.cgpa === '' ? null : form.cgpa,
        graduation_year: form.graduation_year === '' ? null : Number(form.graduation_year),
      };
      await api.put('/profile/', payload);
      await Promise.all([loadProfileAndStrength(), refreshUser()]);
      toast.success('Profile updated and resume score recalculated!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Resume must not exceed 2 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    try {
      await api.post('/profile/resume/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await loadProfileAndStrength();
      toast.success('PDF resume uploaded successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload resume.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const parsedSkills = form.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
        <div className="lg:col-span-4 h-96 bg-white rounded-2xl border border-slate-100" />
        <div className="lg:col-span-8 h-[520px] bg-white rounded-2xl border border-slate-100" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Resume Upload + Strength Analyzer */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-3">PDF Resume</h3>

          {resumeInfo.url ? (
            <div className="p-4 rounded-2xl bg-[#F8F6FF] border border-[#6D4AFF]/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#6D4AFF] text-white flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    {resumeInfo.name || 'resume.pdf'}
                  </p>
                  <p className="text-[11px] text-emerald-600 font-medium">Ready for applications</p>
                </div>
              </div>
              <a
                href={resumeInfo.url}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-white border border-slate-200 text-[#6D4AFF] hover:bg-slate-50 shrink-0"
                title="Open PDF"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              No PDF resume uploaded yet. Upload your resume to apply for jobs.
            </div>
          )}

          <label className="mt-4 w-full py-2.5 px-4 rounded-full bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition">
            <Upload className="w-4 h-4" />
            {uploading
              ? 'Uploading...'
              : resumeInfo.url
                ? 'Replace PDF Resume'
                : 'Upload PDF Resume (Max 2 MB)'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleResumeUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Resume Strength</h3>
          <ResumeStrengthRing percentage={strength.overall_score} />

          <div className="mt-4 space-y-2">
            {(strength.breakdown || []).map((row) => (
              <div key={row.key} className="flex items-center justify-between text-sm py-1">
                <span className="text-slate-500">{row.label}</span>
                <span className="font-bold text-slate-800">{row.score}%</span>
              </div>
            ))}
          </div>

          {strength.tips?.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#6D4AFF]" /> Improvement Tips
              </p>
              {strength.tips.map((tip, idx) => (
                <p
                  key={idx}
                  className="text-xs text-slate-600 bg-[#F8F6FF] p-2.5 rounded-xl leading-relaxed"
                >
                  {tip}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Profile Edit Form */}
      <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Edit Student Profile</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Keep your skills and details up to date for better job recommendations.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">College / University</label>
              <input
                name="college"
                value={form.college}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Department</label>
              <input
                name="department"
                value={form.department}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">CGPA (0 - 10)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                name="cgpa"
                value={form.cgpa}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Graduation Year</label>
              <input
                type="number"
                min="1990"
                max="2100"
                name="graduation_year"
                value={form.graduation_year}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Skills (comma-separated)
            </label>
            <input
              name="skills"
              value={form.skills}
              onChange={handleChange}
              placeholder="Python, Django, React, Tailwind CSS, SQL, Figma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
            />
            {parsedSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {parsedSkills.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className="px-2.5 py-0.5 rounded-full bg-[#F1EDFF] text-[#6D4AFF] text-xs font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Profile Summary</label>
            <textarea
              name="summary"
              rows={3}
              value={form.summary}
              onChange={handleChange}
              placeholder="Brief overview of your skills, interests, and placement goals..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Work Experience / Projects</label>
            <textarea
              name="experience"
              rows={3}
              value={form.experience}
              onChange={handleChange}
              placeholder="Internships, key projects, roles, and measurable impact..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Education Details</label>
            <textarea
              name="education"
              rows={2}
              value={form.education}
              onChange={handleChange}
              placeholder="e.g. B.Tech in Computer Science & Engineering (2022 - 2026)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-sm font-semibold shadow-sm shadow-[#6D4AFF]/25 transition cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
