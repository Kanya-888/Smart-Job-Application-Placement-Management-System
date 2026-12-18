import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bookmark,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  MoreHorizontal,
  Search,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import CompanyBadge from '../components/CompanyBadge';
import ResumeStrengthRing from '../components/ResumeStrengthRing';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

function formatDaysAgo(isoDate) {
  if (!isoDate) return 'Recently';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  if (days === 0) return 'Posted today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

function formatAppliedDate(isoDate) {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  return d.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function StudentDashboardPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [summary, setSummary] = useState({
    total_applications: 0,
    active_applications: 0,
    waiting_for_interview: 0,
    offers_received: 0,
  });
  const [resumeStrength, setResumeStrength] = useState({
    overall_score: 0,
    breakdown: [
      { key: 'profile_summary', label: 'Profile Summary', score: 0 },
      { key: 'work_experience', label: 'Work Experience', score: 0 },
      { key: 'skills', label: 'Skills', score: 0 },
      { key: 'education', label: 'Education', score: 0 },
    ],
    tips: [],
  });
  const [interviews, setInterviews] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);

  // Latest Application Status table state
  const [applications, setApplications] = useState([]);
  const [appPage, setAppPage] = useState(1);
  const [appCount, setAppCount] = useState(0);
  const [appSearch, setAppSearch] = useState('');
  const [appStatus, setAppStatus] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);

  const [loading, setLoading] = useState(true);
  const [appsLoading, setAppsLoading] = useState(false);
  const [applyingJobId, setApplyingJobId] = useState(null);

  const loadDashboardOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, strengthRes, ivRes, recRes] = await Promise.all([
        api.get('/dashboard/summary/'),
        api.get('/dashboard/resume-strength/'),
        api.get('/interviews/'),
        api.get('/jobs/recommended/'),
      ]);
      setSummary(sumRes.data);
      setResumeStrength(strengthRes.data);
      setInterviews(ivRes.data.results || []);
      setRecommendedJobs((recRes.data.results || []).slice(0, 3));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const loadApplications = useCallback(async () => {
    setAppsLoading(true);
    try {
      const params = { page: appPage };
      if (appSearch.trim()) params.search = appSearch.trim();
      if (appStatus) params.status = appStatus;
      const { data } = await api.get('/applications/', { params });
      setApplications(data.results || []);
      setAppCount(data.count || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setAppsLoading(false);
    }
  }, [appPage, appSearch, appStatus, toast]);

  useEffect(() => {
    loadDashboardOverview();
  }, [loadDashboardOverview]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    const handleProfileUpdated = () => loadDashboardOverview();
    window.addEventListener('jobflow:profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('jobflow:profile-updated', handleProfileUpdated);
  }, [loadDashboardOverview]);

  const handleQuickApply = async (job) => {
    if (job.has_applied) return;
    setApplyingJobId(job.id);
    try {
      await api.post(`/jobs/${job.id}/apply/`);
      toast.success(`Applied to ${job.title} at ${job.company}!`);
      loadDashboardOverview();
      loadApplications();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit application.'));
    } finally {
      setApplyingJobId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(appCount / 10));
  const currentMonthLabel = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 bg-white rounded-2xl border border-slate-100" />
            ))}
          </div>
          <div className="xl:col-span-4 h-76 bg-white rounded-2xl border border-slate-100" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-4 h-96 bg-white rounded-2xl border border-slate-100" />
          <div className="xl:col-span-8 h-96 bg-white rounded-2xl border border-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Section: 4 Stat Cards + Schedule */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 2x2 Stat Cards */}
        <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Card 1: Highlighted Purple Card */}
          <div
            onClick={() => navigate('/applications')}
            className="rounded-2xl bg-gradient-to-br from-[#6D4AFF] via-[#6743F7] to-[#8C6EFF] p-6 text-white shadow-lg shadow-[#6D4AFF]/20 cursor-pointer hover:translate-y-[-2px] transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white/95">
                Total Applications Sent
              </span>
              <span className="w-8 h-8 rounded-full border border-white/30 flex items-center justify-center bg-white/10">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-center gap-4 my-4">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5 text-white" />
              </div>
              <span className="text-4xl font-bold tracking-tight">
                {summary.total_applications}
              </span>
            </div>
            <p className="text-xs text-white/80">Overview of all submitted applications</p>
          </div>

          {/* Card 2: Active Applications */}
          <div
            onClick={() => navigate('/applications')}
            className="rounded-2xl bg-white p-6 border border-slate-100 shadow-xs cursor-pointer hover:border-[#6D4AFF]/30 transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Active Applications</span>
              <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-center gap-4 my-4">
              <div className="w-12 h-12 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <span className="text-4xl font-bold text-slate-900 tracking-tight">
                {summary.active_applications}
              </span>
            </div>
            <p className="text-xs text-slate-400">Ongoing applications in progress</p>
          </div>

          {/* Card 3: Waiting for Interview */}
          <div
            onClick={() => navigate('/interviews')}
            className="rounded-2xl bg-white p-6 border border-slate-100 shadow-xs cursor-pointer hover:border-[#6D4AFF]/30 transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Waiting for Interview</span>
              <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-center gap-4 my-4">
              <div className="w-12 h-12 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <span className="text-4xl font-bold text-slate-900 tracking-tight">
                {summary.waiting_for_interview}
              </span>
            </div>
            <p className="text-xs text-slate-400">Applications in the interview queue</p>
          </div>

          {/* Card 4: Offer Received */}
          <div
            onClick={() => navigate('/applications')}
            className="rounded-2xl bg-white p-6 border border-slate-100 shadow-xs cursor-pointer hover:border-[#6D4AFF]/30 transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Offer Received</span>
              <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-center gap-4 my-4">
              <div className="w-12 h-12 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-4xl font-bold text-slate-900 tracking-tight">
                {summary.offers_received}
              </span>
            </div>
            <p className="text-xs text-slate-400">Job offers received from employers</p>
          </div>
        </div>

        {/* Schedule Card */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="text-base font-bold text-slate-900">Schedule</h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 text-xs font-medium text-slate-600">
                <Clock className="w-3.5 h-3.5 text-[#6D4AFF]" />
                {currentMonthLabel}
              </span>
            </div>

            {interviews.length === 0 ? (
              <div className="py-10 text-center">
                <Calendar className="w-9 h-9 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-500">No upcoming interviews</p>
                <p className="text-xs text-slate-400 mt-1">
                  Scheduled interviews will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {interviews.slice(0, 3).map((item) => {
                  const dt = new Date(item.date_time);
                  const dayNum = dt.toLocaleDateString('en-US', { day: '2-digit' });
                  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
                  const timeStr = dt.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={item.id}
                      onClick={() => navigate('/interviews')}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#F8F6FF] transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#F1EDFF] text-[#6D4AFF] flex flex-col items-center justify-center shrink-0">
                          <span className="text-sm font-bold leading-none">{dayNum}</span>
                          <span className="text-[11px] font-medium mt-0.5">{weekday}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-slate-400 truncate">
                            {item.company}
                          </p>
                          <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {item.job_title} • {timeStr} • {item.mode}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to="/interviews"
            className="mt-5 w-full py-2.5 rounded-full border border-slate-200 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            See All
          </Link>
        </div>
      </div>

      {/* Middle Section: Resume Strength Analyzer + Latest Application Status */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Resume Strength Analyzer */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-4">
              Resume Strength Analyzer
            </h2>

            <ResumeStrengthRing percentage={resumeStrength.overall_score} />

            <div className="mt-5 space-y-2.5">
              {(resumeStrength.breakdown || []).map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between text-sm py-1 border-b border-slate-50 last:border-b-0"
                >
                  <span className="text-slate-500">{row.label}</span>
                  <span className="font-bold text-slate-800">{row.score}%</span>
                </div>
              ))}
            </div>

            {resumeStrength.tips?.length > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-[#F8F6FF] border border-[#6D4AFF]/15 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 leading-relaxed">
                  {resumeStrength.tips[0]}
                </p>
              </div>
            )}
          </div>

          <Link
            to="/profile"
            className="mt-5 w-full py-2.5 rounded-full bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-center text-sm font-semibold shadow-sm shadow-[#6D4AFF]/25 transition"
          >
            Improve Resume
          </Link>
        </div>

        {/* Latest Application Status Table */}
        <div className="xl:col-span-8 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <h2 className="text-base font-bold text-slate-900">
                Latest Application Status
              </h2>
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1 sm:w-52">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={appSearch}
                    onChange={(e) => {
                      setAppSearch(e.target.value);
                      setAppPage(1);
                    }}
                    placeholder="Search"
                    className="w-full pl-9 pr-3 py-1.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
                  />
                </div>
                <div className="relative">
                  <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={appStatus}
                    onChange={(e) => {
                      setAppStatus(e.target.value);
                      setAppPage(1);
                    }}
                    aria-label="Filter applications by status"
                    className="pl-8 pr-6 py-1.5 rounded-full border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 cursor-pointer"
                  >
                    <option value="">All Status</option>
                    <option value="Applied">Applied</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Selected">Selected</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Name</th>
                    <th className="py-3 px-3">Position</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Applied On</th>
                    <th className="py-3 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {appsLoading ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                        Loading applications...
                      </td>
                    </tr>
                  ) : applications.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center">
                        <p className="text-sm font-medium text-slate-500">
                          No applications found
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Explore recommended jobs below or browse Job Listings to apply.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    applications.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-3">
                            <CompanyBadge company={app.job?.company} size="sm" />
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800 truncate">
                                {app.job?.company}
                              </p>
                              <p className="text-xs text-slate-400 truncate">
                                {app.job?.location}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-medium text-slate-700 whitespace-nowrap">
                          {app.job?.title}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatAppliedDate(app.applied_at)}
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <button
                            onClick={() => setSelectedApp(app)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                            aria-label="View application details"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
            <span className="text-xs font-medium text-slate-500">
              Page {appPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAppPage((p) => Math.max(1, p - 1))}
                disabled={appPage <= 1}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setAppPage((p) => Math.min(totalPages, p + 1))}
                disabled={appPage >= totalPages}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Recommended Jobs */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">Recommended Jobs</h2>
          <Link
            to="/jobs"
            className="px-4 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            See All
          </Link>
        </div>

        {recommendedJobs.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center">
            <p className="text-sm font-medium text-slate-600">
              No active jobs available right now.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Update your skills in your Profile to improve recommendations.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {recommendedJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:border-[#6D4AFF]/35 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#F1EDFF] text-[#6D4AFF] text-[11px] font-semibold">
                      {formatDaysAgo(job.created_at)}
                    </span>
                    <button
                      onClick={() => handleQuickApply(job)}
                      disabled={job.has_applied || applyingJobId === job.id}
                      title={job.has_applied ? 'Already applied' : 'Quick apply'}
                      className={`p-2 rounded-xl border transition cursor-pointer ${
                        job.has_applied
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                          : 'border-slate-200 text-slate-500 hover:text-[#6D4AFF] hover:border-[#6D4AFF]/40'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 truncate">{job.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {job.company} • {job.location}
                      </p>
                    </div>
                    <CompanyBadge company={job.company} size="md" />
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6D4AFF]">
                    {job.match_percentage > 0
                      ? `${job.match_percentage}% skill match`
                      : job.job_type}
                  </span>
                  <button
                    onClick={() => handleQuickApply(job)}
                    disabled={job.has_applied || applyingJobId === job.id}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      job.has_applied
                        ? 'bg-emerald-50 text-emerald-600 cursor-default'
                        : 'bg-[#6D4AFF] hover:bg-[#5735E8] text-white'
                    }`}
                  >
                    {job.has_applied
                      ? 'Applied'
                      : applyingJobId === job.id
                        ? 'Applying...'
                        : 'Apply Now'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Application Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Application Details</h3>
              <button
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <CompanyBadge company={selectedApp.job?.company} size="lg" />
                <div>
                  <p className="font-bold text-slate-900">{selectedApp.job?.title}</p>
                  <p className="text-xs text-slate-500">
                    {selectedApp.job?.company} • {selectedApp.job?.location}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500">Current Status</span>
                <StatusBadge status={selectedApp.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Applied Date</span>
                <span className="font-medium text-slate-800">
                  {formatAppliedDate(selectedApp.applied_at)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Salary Range</span>
                <span className="font-medium text-slate-800">
                  {selectedApp.job?.salary_range || 'Not specified'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
