import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  Search,
  XCircle,
} from 'lucide-react';
import CompanyBadge from '../components/CompanyBadge';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

function StatusTimeline({ status }) {
  const isRejected = status === 'Rejected';
  const steps = ['Applied', 'Shortlisted', isRejected ? 'Rejected' : 'Selected'];
  const activeIdx =
    status === 'Applied' ? 0 : status === 'Shortlisted' ? 1 : 2;

  return (
    <div className="flex items-center gap-2 min-w-[230px]">
      {steps.map((step, idx) => {
        const done = idx <= activeIdx;
        const rejectedStep = isRejected && idx === 2;
        return (
          <div key={step} className="flex items-center gap-2 flex-1">
            <div className="flex items-center gap-1">
              {rejectedStep ? (
                <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
              ) : done ? (
                <CheckCircle2 className="w-4 h-4 text-[#6D4AFF] shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-slate-300 shrink-0" />
              )}
              <span
                className={`text-[11px] font-medium ${
                  rejectedStep
                    ? 'text-rose-600'
                    : done
                      ? 'text-slate-800'
                      : 'text-slate-400'
                }`}
              >
                {step}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`h-0.5 flex-1 rounded-full ${
                  idx < activeIdx ? 'bg-[#6D4AFF]' : 'bg-slate-200'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function MyApplicationsPage() {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/applications/', { params });
      setApplications(data.results || []);
      setCount(data.count || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, toast]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const totalPages = Math.max(1, Math.ceil(count / 10));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">My Applications</h2>
            <p className="text-xs text-slate-400">
              Track status progression and interview milestones for every job you applied to.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search company or job..."
                className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
              />
            </div>
            <div className="relative">
              <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-6 py-2 rounded-full border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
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

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="py-14 text-center">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">No applications found</p>
            <p className="text-xs text-slate-400 mt-1">
              Apply to jobs in Job Listings to see your status timeline here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-3">Company</th>
                  <th className="py-3 px-3">Position</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Status Timeline</th>
                  <th className="py-3 px-3">Applied On</th>
                  <th className="py-3 pl-3">Last Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 pr-3">
                      <div className="flex items-center gap-3">
                        <CompanyBadge company={app.job?.company} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-800">{app.job?.company}</p>
                          <p className="text-xs text-slate-400">{app.job?.location}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3 font-medium text-slate-800 whitespace-nowrap">
                      {app.job?.title}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-4 px-3">
                      <StatusTimeline status={app.status} />
                    </td>
                    <td className="py-4 px-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </td>
                    <td className="py-4 pl-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(app.updated_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500">
            Page {page} of {totalPages} ({count} total)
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
      </div>
    </div>
  );
}
