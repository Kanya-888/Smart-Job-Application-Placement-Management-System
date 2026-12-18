import { useCallback, useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Video } from 'lucide-react';
import CompanyBadge from '../components/CompanyBadge';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function InterviewSchedulePage() {
  const toast = useToast();
  const [interviews, setInterviews] = useState([]);
  const [includePast, setIncludePast] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/interviews/', {
        params: includePast ? { include_past: 'true' } : {},
      });
      setInterviews(data.results || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load interview schedule.'));
    } finally {
      setLoading(false);
    }
  }, [includePast, toast]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Interview Schedule</h2>
          <p className="text-xs text-slate-400">
            Stay prepared for upcoming placement tests, technical rounds, and HR interviews.
          </p>
        </div>
        <div className="inline-flex rounded-full bg-slate-100 p-1 self-start">
          <button
            onClick={() => setIncludePast(false)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              !includePast ? 'bg-white text-[#6D4AFF] shadow-xs' : 'text-slate-600'
            }`}
          >
            Upcoming
          </button>
          <button
            onClick={() => setIncludePast(true)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              includePast ? 'bg-white text-[#6D4AFF] shadow-xs' : 'text-slate-600'
            }`}
          >
            All Rounds
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 bg-white rounded-2xl border border-slate-100" />
          ))}
        </div>
      ) : interviews.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-slate-100 text-center">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-base font-semibold text-slate-700">No interviews scheduled</p>
          <p className="text-xs text-slate-400 mt-1">
            When an admin schedules an interview for your shortlisted application, it will show up here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {interviews.map((item) => {
            const dt = new Date(item.date_time);
            const day = dt.toLocaleDateString('en-US', { day: '2-digit' });
            const month = dt.toLocaleDateString('en-US', { month: 'short' });
            const time = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs flex items-start gap-4"
              >
                <div className="w-14 h-16 rounded-2xl bg-[#F1EDFF] text-[#6D4AFF] flex flex-col items-center justify-center shrink-0">
                  <span className="text-lg font-bold leading-none">{day}</span>
                  <span className="text-xs font-semibold uppercase mt-1">{month}</span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 truncate">{item.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {item.job_title} at {item.company}
                      </p>
                    </div>
                    <CompanyBadge company={item.company} size="sm" />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#6D4AFF]" />
                      {time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {item.mode === 'Online' ? (
                        <Video className="w-3.5 h-3.5 text-[#6D4AFF]" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-[#6D4AFF]" />
                      )}
                      {item.mode}
                    </span>
                    <StatusBadge status={item.application_status} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
