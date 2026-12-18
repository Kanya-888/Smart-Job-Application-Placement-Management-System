import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Search,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import api, { extractErrorMessage } from '../../services/api';

export default function AdminStudentsPage() {
  const toast = useToast();

  const [students, setStudents] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page };
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/admin/students/', { params });
      setStudents(data.results || []);
      setCount(data.count || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load students.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, toast]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleToggleActive = async (student) => {
    try {
      if (student.is_active) {
        await api.delete(`/admin/students/${student.id}/`);
        toast.info(`${student.full_name} deactivated.`);
      } else {
        await api.patch(`/admin/students/${student.id}/`, { is_active: true });
        toast.success(`${student.full_name} reactivated.`);
      }
      loadStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update student status.'));
    }
  };

  const totalPages = Math.max(1, Math.ceil(count / 10));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Registered Students</h2>
            <p className="text-xs text-slate-400">
              Search student profiles, inspect resumes, and manage account status.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, college, skills..."
              className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="py-14 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">No students found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-3">Student</th>
                  <th className="py-3 px-3">College & Dept</th>
                  <th className="py-3 px-3">CGPA</th>
                  <th className="py-3 px-3">Applications</th>
                  <th className="py-3 px-3">Account</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 pr-3">
                      <p className="font-semibold text-slate-800">{st.full_name}</p>
                      <p className="text-xs text-slate-400">{st.email}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600">
                      <p className="font-medium text-slate-700">{st.profile?.college || '-'}</p>
                      <p className="text-slate-400">{st.profile?.department || '-'}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs font-semibold text-slate-700">
                      {st.profile?.cgpa ?? '-'}
                    </td>
                    <td className="py-3.5 px-3 text-xs font-semibold text-slate-700">
                      {st.application_count ?? 0}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          st.is_active
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {st.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedStudent(st)}
                          className="p-2 rounded-lg text-slate-500 hover:text-[#6D4AFF] hover:bg-[#F1EDFF] cursor-pointer"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(st)}
                          className={`p-2 rounded-lg cursor-pointer ${
                            st.is_active
                              ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                              : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={st.is_active ? 'Deactivate Student' : 'Reactivate Student'}
                        >
                          {st.is_active ? (
                            <UserX className="w-4 h-4" />
                          ) : (
                            <UserCheck className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500">
            Page {page} of {totalPages} ({count} students)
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

      {/* View Student Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedStudent.full_name}</h3>
                <p className="text-xs text-slate-500">
                  @{selectedStudent.username} • {selectedStudent.email}
                </p>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-600">
              <p>
                <strong className="text-slate-800">College:</strong>{' '}
                {selectedStudent.profile?.college || '-'}
              </p>
              <p>
                <strong className="text-slate-800">Department:</strong>{' '}
                {selectedStudent.profile?.department || '-'} (Class of{' '}
                {selectedStudent.profile?.graduation_year || '-'})
              </p>
              <p>
                <strong className="text-slate-800">CGPA:</strong>{' '}
                {selectedStudent.profile?.cgpa ?? '-'}
              </p>
              <p>
                <strong className="text-slate-800">Skills:</strong>{' '}
                {selectedStudent.profile?.skills || '-'}
              </p>
              {selectedStudent.profile?.summary && (
                <div>
                  <strong className="text-slate-800 block">Summary</strong>
                  <p className="text-xs mt-1 leading-relaxed">{selectedStudent.profile.summary}</p>
                </div>
              )}
              {selectedStudent.profile?.experience && (
                <div>
                  <strong className="text-slate-800 block">Experience</strong>
                  <p className="text-xs mt-1 leading-relaxed">
                    {selectedStudent.profile.experience}
                  </p>
                </div>
              )}
              <div className="pt-2">
                {selectedStudent.profile?.resume_url ? (
                  <a
                    href={selectedStudent.profile.resume_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6D4AFF] text-white text-xs font-semibold"
                  >
                    Open PDF Resume <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">No PDF resume uploaded</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
