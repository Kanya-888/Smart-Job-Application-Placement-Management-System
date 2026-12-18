import { useCallback, useEffect, useState } from 'react';
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  Search,
  X,
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api, { extractErrorMessage } from '../../services/api';

export default function AdminApplicationsPage() {
  const toast = useToast();

  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [jobFilter, setJobFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [scheduleApp, setScheduleApp] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    title: 'Technical Interview',
    date_time: '',
    mode: 'Online',
  });
  const [scheduling, setScheduling] = useState(false);

  const loadJobsDropdown = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/jobs/');
      setJobs(data.results || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (jobFilter) params.job = jobFilter;
      const { data } = await api.get('/admin/applications/', { params });
      setApplications(data.results || []);
      setCount(data.count || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, jobFilter, toast]);

  useEffect(() => {
    loadJobsDropdown();
  }, [loadJobsDropdown]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      const { data } = await api.patch(`/admin/applications/${appId}/status/`, {
        status: newStatus,
      });
      setApplications((prev) => prev.map((a) => (a.id === appId ? data : a)));
      toast.success(`Status updated to ${newStatus}. Student notified!`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update status.'));
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!scheduleApp) return;
    setScheduling(true);
    try {
      await api.post('/admin/interviews/', {
        application: scheduleApp.id,
        title: interviewForm.title,
        date_time: new Date(interviewForm.date_time).toISOString(),
        mode: interviewForm.mode,
      });
      toast.success(`Interview scheduled for ${scheduleApp.student_name}!`);
      setScheduleApp(null);
      loadApplications();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to schedule interview.'));
    } finally {
      setScheduling(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(count / 10));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Student Applications</h2>
            <p className="text-xs text-slate-400">
              Review uploaded resumes, update application status, and schedule interviews.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search student or job..."
                className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>

            <select
              value={jobFilter}
              onChange={(e) => {
                setJobFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-full border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            >
              <option value="">All Jobs</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.company})
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-full border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            >
              <option value="">All Status</option>
              <option value="Applied">Applied</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="py-14 text-center">
            <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">No applications match your filter</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-3">Student</th>
                  <th className="py-3 px-3">Job & Company</th>
                  <th className="py-3 px-3">Resume</th>
                  <th className="py-3 px-3">Current Status</th>
                  <th className="py-3 px-3">Update Status</th>
                  <th className="py-3 pl-3 text-right">Interview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 pr-3">
                      <p className="font-semibold text-slate-800">{app.student_name}</p>
                      <p className="text-xs text-slate-400">
                        {app.student_email} {app.student_cgpa ? `• CGPA ${app.student_cgpa}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-medium text-slate-800">{app.job_title}</p>
                      <p className="text-xs text-slate-400">{app.company}</p>
                    </td>
                    <td className="py-3.5 px-3">
                      {app.resume_url ? (
                        <a
                          href={app.resume_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F1EDFF] text-[#6D4AFF] text-xs font-semibold hover:bg-[#E4DCFF]"
                        >
                          View PDF <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No Resume</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-3.5 px-3">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 cursor-pointer"
                      >
                        <option value="Applied">Applied</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Selected">Selected</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <button
                        onClick={() => {
                          setScheduleApp(app);
                          setInterviewForm({
                            title: `${app.company} Technical Round`,
                            date_time: '',
                            mode: 'Online',
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#6D4AFF] hover:text-[#6D4AFF] cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Schedule
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500">
            Page {page} of {totalPages} ({count} applications)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Schedule Interview Modal */}
      {scheduleApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Schedule Interview</h3>
              <button
                onClick={() => setScheduleApp(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Candidate: <strong>{scheduleApp.student_name}</strong> • {scheduleApp.job_title} at{' '}
              {scheduleApp.company}
            </p>
            <form onSubmit={handleScheduleInterview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Interview / Test Title
                </label>
                <input
                  required
                  value={interviewForm.title}
                  onChange={(e) => setInterviewForm({ ...interviewForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Date & Time
                </label>
                <input
                  required
                  type="datetime-local"
                  value={interviewForm.date_time}
                  onChange={(e) => setInterviewForm({ ...interviewForm, date_time: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mode</label>
                <select
                  value={interviewForm.mode}
                  onChange={(e) => setInterviewForm({ ...interviewForm, mode: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setScheduleApp(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="px-5 py-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {scheduling ? 'Scheduling...' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
