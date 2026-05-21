import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import DataTable from '../../components/ui/DataTable';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Toast from '../../components/ui/Toast';
import { formatRupiah, formatDate } from '../../utils/format';
import { Search, Plus, CheckCircle, XCircle, Eye } from 'lucide-react';

const STATUS_COLORS = {
  pending: 'bg-brand-yellow text-slate-900',
  approved: 'bg-blue-100 text-blue-800 border-blue-900',
  disbursed: 'bg-brand-mint text-slate-900',
  completed: 'bg-slate-200 text-slate-700',
  rejected: 'bg-rose-100 text-rose-700 border-rose-900',
  defaulted: 'bg-orange-100 text-orange-800 border-orange-900',
};

const STATUS_LABELS = {
  pending: 'Menunggu', approved: 'Disetujui', disbursed: 'Berjalan',
  completed: 'Lunas', rejected: 'Ditolak', defaulted: 'Macet',
};

export const LoanList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const urlParams = new URLSearchParams(location.search);
  const preselectedMemberId = urlParams.get('memberId') || '';

  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState(null);
  const [rejectModal, setRejectModal] = useState(null); // loanId
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [disburseModal, setDisburseModal] = useState(null); // loanId
  const [disburseDate, setDisburseDate] = useState(new Date().toISOString().split('T')[0]);

  const showToast = (message, type = 'success') => setToast({ message, type });

  const fetchLoans = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, search, status: statusFilter };
      if (preselectedMemberId) params.memberId = preselectedMemberId;
      const res = await api.get('/loans', params);
      if (res.status === 'success') {
        setLoans(res.data);
        setPagination(res.pagination);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchLoans(1), 400);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  const handleApprove = async (loanId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/loans/${loanId}/approve`);
      showToast(res.message);
      fetchLoans(pagination.page);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return showToast('Alasan penolakan wajib diisi', 'error');
    setActionLoading(true);
    try {
      const res = await api.patch(`/loans/${rejectModal}/reject`, { rejectionReason: rejectReason });
      showToast(res.message);
      setRejectModal(null);
      setRejectReason('');
      fetchLoans(pagination.page);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisburse = async () => {
    setActionLoading(true);
    try {
      const res = await api.post(`/loans/${disburseModal}/disburse`, { disbursementDate: disburseDate });
      showToast(res.message);
      setDisburseModal(null);
      fetchLoans(pagination.page);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const canApprove = user && ['admin', 'pengurus'].includes(user.role);
  const canDisburse = user && ['admin', 'bendahara'].includes(user.role);

  const tableHeaders = [
    { key: 'id', label: 'ID Pinjaman', render: (val) => <span className="font-display font-black text-slate-900">#{val}</span> },
    { key: 'member_number', label: 'No. Anggota', render: (val) => <span className="font-display font-black">{val}</span> },
    { key: 'full_name', label: 'Nama Anggota' },
    { key: 'amount', label: 'Pokok Pinjaman', render: (val) => <span className="font-bold">{formatRupiah(val)}</span> },
    { key: 'tenor_months', label: 'Tenor', render: (val) => <span className="font-bold">{val} Bln</span> },
    { key: 'monthly_installment', label: 'Angsuran/Bln', render: (val) => <span className="font-display font-black text-slate-900">{formatRupiah(val)}</span> },
    {
      key: 'status', label: 'Status',
      render: (val) => (
        <span className={`memphis-badge capitalize ${STATUS_COLORS[val] || ''}`}>
          {STATUS_LABELS[val] || val}
        </span>
      )
    },
    { key: 'applied_date', label: 'Tgl. Ajuan', render: (val) => <span className="text-xs font-bold">{formatDate(val)}</span> },
    {
      key: 'actions', label: 'Aksi',
      render: (_, item) => (
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/loans/${item.id}`)}
            className="p-1.5 border-2 border-slate-900 rounded bg-white hover:bg-slate-100 shadow-[1px_1px_0px_0px_#0F172A] transition-colors"
            title="Lihat Detail"
          >
            <Eye size={15} />
          </button>
          {canApprove && item.status === 'pending' && (
            <button
              onClick={() => handleApprove(item.id)}
              className="p-1.5 border-2 border-slate-900 rounded bg-brand-mint text-slate-900 hover:bg-emerald-400 shadow-[1px_1px_0px_0px_#0F172A] transition-colors"
              title="Setujui Pinjaman"
            >
              <CheckCircle size={15} />
            </button>
          )}
          {canApprove && item.status === 'pending' && (
            <button
              onClick={() => setRejectModal(item.id)}
              className="p-1.5 border-2 border-rose-900 rounded bg-rose-500 text-white hover:bg-rose-600 shadow-[1px_1px_0px_0px_#EF4444] transition-colors"
              title="Tolak Pinjaman"
            >
              <XCircle size={15} />
            </button>
          )}
          {canDisburse && item.status === 'approved' && (
            <button
              onClick={() => setDisburseModal(item.id)}
              className="p-1.5 border-2 border-slate-900 rounded bg-brand-yellow text-slate-900 hover:bg-yellow-400 shadow-[1px_1px_0px_0px_#0F172A] transition-colors text-xs font-bold px-2"
              title="Cairkan Dana"
            >
              Cairkan
            </button>
          )}
        </div>
      )
    },
  ];

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-3 border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-display font-black text-slate-900">Daftar Pinjaman</h2>
          <p className="text-sm font-bold text-slate-500 mt-1">Pantau pengajuan, status persetujuan, dan pencairan dana pinjaman.</p>
        </div>
        <Button variant="yellow" onClick={() => navigate('/loans/apply')}>
          <Plus size={16} /><span>Ajukan Pinjaman</span>
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-3 relative flex items-center">
            <Search className="absolute left-3.5 text-slate-400" size={18} />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              className="memphis-input w-full pl-12"
              placeholder="Cari berdasarkan nama anggota atau nomor anggota..." />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="memphis-input">
            <option value="">Semua Status</option>
            <option value="pending">Menunggu</option>
            <option value="approved">Disetujui</option>
            <option value="disbursed">Sedang Berjalan</option>
            <option value="completed">Lunas</option>
            <option value="rejected">Ditolak</option>
            <option value="defaulted">Macet</option>
          </select>
        </div>
      </Card>

      <DataTable
        headers={tableHeaders} data={loans} loading={loading}
        emptyMessage="Tidak ada data pinjaman yang cocok."
        pagination={{ page: pagination.page, totalPages: pagination.totalPages, onPageChange: fetchLoans }}
      />

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="memphis-card w-full max-w-sm bg-white animate-in zoom-in-95 duration-200">
            <div className="p-5 bg-rose-500 border-b-3 border-slate-900">
              <h3 className="text-lg font-display font-black text-white">Tolak Pinjaman #{rejectModal}</h3>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm font-bold text-slate-600">Masukkan alasan penolakan yang jelas untuk anggota.</p>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                className="memphis-input w-full h-28 resize-none"
                placeholder="Alasan penolakan..."
              />
              <div className="flex gap-3 justify-end">
                <Button onClick={() => { setRejectModal(null); setRejectReason(''); }} variant="white">Batal</Button>
                <Button onClick={handleReject} variant="navy" loading={actionLoading}>Konfirmasi Tolak</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disburse Modal */}
      {disburseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="memphis-card w-full max-w-sm bg-white animate-in zoom-in-95 duration-200">
            <div className="p-5 bg-brand-mint border-b-3 border-slate-900">
              <h3 className="text-lg font-display font-black text-slate-900">Cairkan Pinjaman #{disburseModal}</h3>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm font-bold text-slate-600">Tentukan tanggal pencairan dana. Jadwal angsuran akan dibuat otomatis.</p>
              <div className="flex flex-col gap-1.5">
                <label className="font-display font-bold text-slate-800 text-sm">Tanggal Pencairan</label>
                <input type="date" value={disburseDate} onChange={e => setDisburseDate(e.target.value)} className="memphis-input" />
              </div>
              <div className="flex gap-3 justify-end">
                <Button onClick={() => setDisburseModal(null)} variant="white">Batal</Button>
                <Button onClick={handleDisburse} variant="mint" loading={actionLoading}>Cairkan Dana</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoanList;
