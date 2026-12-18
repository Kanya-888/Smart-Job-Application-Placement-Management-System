import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Briefcase, Calendar, FileCheck2, Users } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api, { extractErrorMessage } from '../../services/api';

const STATUS_COLORS = {
  Applied: '#0EA5E9',
  Shortlisted: '#6D4AFF',
  Selected: '#10B981',
  Rejected: '#F43F5E',
};

export default function AdminDashboardPage() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [recentApps, setRecentApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [statsRes, appsRes] = await Promise.all([
          api.get('/admin/stats/'),
          api.get('/admin/applications/'),
        ]);
        setStats(statsRes.data);
        setRecentApps((appsRes.data.results || []).slice(0, 5));
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load admin overview.'));
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [toast]);

  if (loading || !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 bg-white rounded-2xl border border-slate-100" />
          ))}
        </div>
        <div className="h-80 bg-white rounded-2xl border border-slate-100" />
      </div>
    );
  }

  const chartData = Object.entries(stats.applications_by_status || {}).map(([name, count]) => ({
    name,
    count,
    fill: STATUS_COLORS[name] || '#6D4AFF',
  }));

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Link
          to="/admin/applications"
          className="rounded-2xl bg-gradient-to-br from-[#6D4AFF] via-[#6743F7] to-[#8C6EFF] p-6 text-white shadow-lg shadow-[#6D4AFF]/20 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Total Applications</span>
            <span className="w-8 h-8 rounded-full border border-white/30 bg-white/10 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-center gap-4 my-4">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <span className="text-4xl font-bold">{stats.total_applications}</span>
          </div>
          <p className="text-xs text-white/80">Across all campus drives</p>
        </Link>

        <Link
          to="/admin/jobs"
          className="rounded-2xl bg-white p-6 border border-slate-100 shadow-xs hover:border-[#6D4AFF]/30 transition flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Active Job Drives</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-center gap-4 my-4">
            <div className="w-12 h-12 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-4xl font-bold text-slate-900">{stats.active_jobs}</span>
          </div>
          <p className="text-xs text-slate-400">{stats.total_jobs} total jobs posted</p>
        </Link>

        <Link
          to="/admin/students"
          className="rounded-2xl bg-white p-6 border border-slate-100 shadow-xs hover:border-[#6D4AFF]/30 transition flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Registered Students</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-center gap-4 my-4">
            <div className="w-12 h-12 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-4xl font-bold text-slate-900">{stats.total_students}</span>
          </div>
          <p className="text-xs text-slate-400">{stats.active_students} active accounts</p>
        </Link>

        <Link
          to="/admin/applications"
          className="rounded-2xl bg-white p-6 border border-slate-100 shadow-xs hover:border-[#6D4AFF]/30 transition flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Upcoming Interviews</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-center gap-4 my-4">
            <div className="w-12 h-12 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <span className="text-4xl font-bold text-slate-900">{stats.upcoming_interviews}</span>
          </div>
          <p className="text-xs text-slate-400">Scheduled interview sessions</p>
        </Link>
      </div>

      {/* Bar Chart + Recent Applications */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Applications by Status</h2>
          <p className="text-xs text-slate-400 mb-6">
            Real-time distribution across Applied, Shortlisted, Selected, and Rejected stages.
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F8F6FF' }}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[10, 10, 0, 0]} maxBarSize={56}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Recent Applications</h2>
              <Link to="/admin/applications" className="text-xs font-semibold text-[#6D4AFF] hover:underline">
                View All
              </Link>
            </div>
            {recentApps.length === 0 ? (
              <p className="text-sm text-slate-400 py-12 text-center">No applications submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentApps.map((app) => (
                  <div key={app.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {app.student_name}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {app.job_title} • {app.company}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
