import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Filter,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import CompanyBadge from '../components/CompanyBadge';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

function formatDaysAgo(isoDate) {
  if (!isoDate) return 'Recently';
  const days = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 86400000));
  if (days === 0) return 'Posted today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

export default function JobListingsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [detailJob, setDetailJob] = useState(null);
  const [confirmJob, setConfirmJob] = useState(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearch(q);
    setPage(1);
  }, [searchParams]);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = recommendedOnly ? '/jobs/recommended/' : '/jobs/';
      const params = { page };
      if (!recommendedOnly) {
        if (search.trim()) params.search = search.trim();
        if (location.trim()) params.location = location.trim();
        if (jobType) params.job_type = jobType;
      }
      const { data } = await api.get(endpoint, { params });
      setJobs(data.results || []);
      setCount(data.count || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load job listings.'));
    } finally {
      setLoading(false);
    }
  }, [recommendedOnly, page, search, location, jobType, toast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleConfirmApply = async () => {
    if (!confirmJob) return;
    setApplying(true);
    try {
      await api.post(`/jobs/${confirmJob.id}/apply/`);
      toast.success(`Application submitted for ${confirmJob.title} at ${confirmJob.company}!`);
      setJobs((prev) =>
        prev.map((j) => (j.id === confirmJob.id ? { ...j, has_applied: true } : j))
      );
      setConfirmJob(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit application.'));
    } finally {
      setApplying(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(count / 10));

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-100 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Job Listings</h2>
            <p className="text-xs text-slate-400">
              Explore active placement drives and internships tailored to your skills.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRecommendedOnly((prev) => !prev);
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
              recommendedOnly
                ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                : 'bg-[#F8F6FF] text-[#6D4AFF] border-[#6D4AFF]/25 hover:bg-[#F1EDFF]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {recommendedOnly ? 'Showing Recommended Match' : 'Rank by Skill Match'}
          </button>
        </div>

        {!recommendedOnly && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearch(val);
                  setPage(1);
                  if (val) setSearchParams({ search: val });
                  else setSearchParams({});
                }}
                placeholder="Search title, company, or skill..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>

            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by location..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>

            <div className="relative">
              <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={jobType}
                onChange={(e) => {
                  setJobType(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              >
                <option value="">All Job Types</option>
                <option value="Full-Time">Full-Time</option>
                <option value="Internship">Internship</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Contract">Contract</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Job Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 bg-white rounded-2xl border border-slate-100" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-slate-100 text-center">
          <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-700">No matching jobs found</p>
          <p className="text-xs text-slate-400 mt-1">
            Try clearing your filters or searching a different role.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {jobs.map((job) => {
            const skills = (job.required_skills || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 4);

            return (
              <div
                key={job.id}
                className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:border-[#6D4AFF]/35 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#F1EDFF] text-[#6D4AFF] text-[11px] font-semibold">
                      {formatDaysAgo(job.created_at)}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                      {job.job_type}
                    </span>
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-base truncate">{job.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {job.company} • {job.location}
                      </p>
                    </div>
                    <CompanyBadge company={job.company} size="md" />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                    {job.salary_range && (
                      <span className="inline-flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                        {job.salary_range}
                      </span>
                    )}
                    {job.deadline && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Due {job.deadline}
                      </span>
                    )}
                  </div>

                  {skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailJob(job)}
                    className="text-xs font-semibold text-slate-600 hover:text-[#6D4AFF] cursor-pointer"
                  >
                    View Details
                  </button>

                  {job.has_applied ? (
                    <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Applied
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmJob(job)}
                      className="px-4 py-1.5 rounded-full bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-xs font-semibold transition cursor-pointer"
                    >
                      Apply
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {count > 0 && (
        <div className="flex items-center justify-between bg-white rounded-2xl px-5 py-3.5 border border-slate-100">
          <span className="text-xs font-medium text-slate-500">
            Page {page} of {totalPages} ({count} jobs)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Job Details Modal */}
      {detailJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <CompanyBadge company={detailJob.company} size="lg" />
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{detailJob.title}</h3>
                  <p className="text-xs text-slate-500">
                    {detailJob.company} • {detailJob.location} • {detailJob.job_type}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDetailJob(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-slate-600">
              {detailJob.salary_range && (
                <p>
                  <strong className="text-slate-800">Compensation:</strong> {detailJob.salary_range}
                </p>
              )}
              {detailJob.deadline && (
                <p>
                  <strong className="text-slate-800">Application Deadline:</strong> {detailJob.deadline}
                </p>
              )}
              <div>
                <strong className="text-slate-800 block mb-1">Description</strong>
                <p className="whitespace-pre-line leading-relaxed text-xs sm:text-sm">
                  {detailJob.description}
                </p>
              </div>
              {detailJob.required_skills && (
                <div>
                  <strong className="text-slate-800 block mb-1.5">Required Skills</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {detailJob.required_skills
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-full bg-[#F1EDFF] text-[#6D4AFF] text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => setDetailJob(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
              >
                Close
              </button>
              {!detailJob.has_applied && (
                <button
                  onClick={() => {
                    const target = detailJob;
                    setDetailJob(null);
                    setConfirmJob(target);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-sm font-semibold cursor-pointer"
                >
                  Apply Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Apply Confirmation Modal */}
      {confirmJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900">Confirm Job Application</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Submit your application for <strong>{confirmJob.title}</strong> at{' '}
              <strong>{confirmJob.company}</strong>? Your uploaded PDF resume will be shared with the placement team.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => setConfirmJob(null)}
                disabled={applying}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmApply}
                disabled={applying}
                className="px-5 py-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {applying ? 'Submitting...' : 'Confirm & Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
