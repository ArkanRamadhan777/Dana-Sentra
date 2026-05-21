import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import Toast from '../../components/ui/Toast';
import { formatRupiah, formatDate } from '../../utils/format';
import {
  ArrowLeft, CheckCircle, Clock, AlertTriangle, Zap,
  User, Phone, MapPin, CreditCard
} from 'lucide-react';

const INST_STATUS_COLORS = {
  belum_bayar: 'bg-slate-100 text-slate-700',
  sebagian: 'bg-brand-yellow text-slate-900',
  lunas: 'bg-brand-mint text-slate-900',
  telat: 'bg-rose-100 text-rose-700 border-rose-900',
};

const INST_STATUS_LABELS = {
  belum_bayar: 'Belum Bayar',
  sebagian: 'Sebagian',
  lunas: 'Lunas',
  telat: 'Telat',
};

const LOAN_STATUS_COLORS = {
  pending: 'bg-brand-yellow',
  approved: 'bg-blue-200',
  disbursed: 'bg-brand-mint',
  completed: 'bg-slate-200',
  rejected: 'bg-rose-200',
  defaulted: 'bg-orange-200',
};

export const LoanDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [settlement, setSettlement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [settlementLoading, setSettlementLoading] = useState(false);
  const [settleModal, setSettleModal] = useState(false);
  const [settleDate, setSettleDate] = useState(new Date().toISOString().split('T')[0]);
  const [actionLoading, setActionLoading] = useState(false);

  const showToast = (msg, type = 'success') => setToast({ message: msg, type });

  const canDisburseOrSettle = user && ['admin', 'bendahara'].includes(user.role);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/loans/${id}`);
      if (res.status === 'success') setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSettlementPreview = async () => {
    setSettlementLoading(true);
    try {
      const res = await api.get(`/loans/${id}/early-settlement/preview`);
      if (res.status === 'success') setSettlement(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSettlementLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    if (data?.loan?.status === 'disbursed' && canDisburseOrSettle) {
      fetchSettlementPreview();
    }
  }, [data]);

  const handleEarlySettle = async () => {
    setActionLoading(true);
    try {
      const res = await api.post(`/loans/${id}/early-settlement`, { paymentDate: settleDate });
      showToast(res.message);
      setSettleModal(false);
      setTimeout(() => fetchData(), 1000);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingState message="Memuat data pinjaman..." />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;
  if (!data) return null;

  const { loan, installments } = data;
  const paidCount = installments.filter(i => i.status === 'lunas').length;
  const totalCount = installments.length;
  const progressPct = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b-3 border-slate-900 pb-5">
        <button onClick={() => navigate('/loans')} className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors">
          <ArrowLeft size={18} />
          Kembali ke Daftar Pinjaman
        </button>
        <div className="sm:ml-auto flex items-center gap-3">
          <span className={`memphis-badge capitalize ${LOAN_STATUS_COLORS[loan.status] || ''}`}>
            {loan.status}
          </span>
          <span className="font-display font-black text-xl text-slate-900">Pinjaman #{loan.id}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Loan Details */}
        <div className="space-y-5 lg:col-span-1">
          {/* Borrower Card */}
          <Card accentColor="#FACC15" title="Data Peminjam">
            <div className="space-y-3">
              {[
                { icon: <User size={15} />, label: 'Nama', val: loan.full_name },
                { icon: <CreditCard size={15} />, label: 'No. Anggota', val: loan.member_number },
                { icon: <Phone size={15} />, label: 'No. HP', val: loan.member_phone || '-' },
                { icon: <MapPin size={15} />, label: 'Alamat', val: loan.member_address || '-' },
              ].map(({ icon, label, val }) => (
                <div key={label} className="flex items-start gap-3">
                  <span className="text-slate-400 mt-0.5 shrink-0">{icon}</span>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</p>
                    <p className="text-sm font-bold text-slate-800">{val}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Guarantor Card */}
          {loan.guarantor_name && (
            <Card title="Data Penjamin">
              <div className="space-y-2 text-sm">
                <p className="font-bold text-slate-800">{loan.guarantor_name} <span className="text-xs text-slate-500 font-medium">({loan.guarantor_relationship})</span></p>
                <p className="text-slate-500 font-bold">NIK: {loan.guarantor_nik}</p>
                <p className="text-slate-500 font-bold">HP: {loan.guarantor_phone}</p>
              </div>
            </Card>
          )}

          {/* Loan Params Card */}
          <Card accentColor="#34D399" title="Rincian Pinjaman">
            <div className="space-y-2.5">
              {[
                { label: 'Pokok', val: formatRupiah(loan.amount) },
                { label: 'Tenor', val: `${loan.tenor_months} Bulan` },
                { label: 'Bunga Flat/Bln', val: `${loan.interest_rate}%` },
                { label: 'Angsuran/Bln', val: formatRupiah(loan.monthly_installment) },
                { label: 'Total Kewajiban', val: formatRupiah(loan.total_payable), bold: true },
                { label: 'Tgl. Pengajuan', val: formatDate(loan.applied_date) },
                { label: 'Tgl. Cair', val: loan.disbursed_date ? formatDate(loan.disbursed_date) : '-' },
                { label: 'Tujuan', val: loan.purpose || '-' },
              ].map(({ label, val, bold }) => (
                <div key={label} className="flex justify-between items-center text-sm py-1 border-b border-slate-100 last:border-0">
                  <span className="font-bold text-slate-500">{label}</span>
                  <span className={`font-display ${bold ? 'font-black text-slate-900' : 'font-bold text-slate-700'}`}>{val}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Installments Schedule */}
        <div className="lg:col-span-2 space-y-5">
          {/* Progress Summary */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <p className="font-display font-black text-slate-900 text-lg">
                Jadwal Angsuran
              </p>
              <span className="font-display font-black text-slate-900 text-sm">
                {paidCount}/{totalCount} Lunas ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-5 rounded-full border-2 border-slate-900 bg-slate-100 p-0.5 overflow-hidden mb-1">
              <div
                className="h-full rounded-full bg-brand-mint border-r-2 border-slate-900 transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </Card>

          {/* Installments Table */}
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white font-display text-xs">
                    {['#', 'Jatuh Tempo', 'Total Tagihan', 'Dibayar', 'Sisa', 'Denda', 'Status'].map(h => (
                      <th key={h} className="px-4 py-3 font-bold tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-100">
                  {installments.map((inst) => {
                    const isOverdue = inst.status !== 'lunas' && new Date(inst.due_date) < new Date();
                    const liveStatus = inst.status === 'lunas' ? 'lunas' : isOverdue ? 'telat' : inst.status;
                    return (
                      <tr key={inst.id} className={`transition-colors ${isOverdue ? 'bg-rose-50/60' : 'hover:bg-slate-50/50'}`}>
                        <td className="px-4 py-3 text-sm font-display font-black text-slate-900">{inst.installment_number}</td>
                        <td className="px-4 py-3 text-xs font-bold text-slate-700">{formatDate(inst.due_date)}</td>
                        <td className="px-4 py-3 text-sm font-bold">{formatRupiah(inst.total_amount)}</td>
                        <td className="px-4 py-3 text-sm font-bold text-emerald-700">{formatRupiah(inst.paid_amount)}</td>
                        <td className="px-4 py-3 text-sm font-bold text-rose-600">{formatRupiah(inst.remaining_amount)}</td>
                        <td className="px-4 py-3 text-xs font-bold text-orange-700">
                          {inst.penalty_amount > 0 ? formatRupiah(inst.penalty_amount) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`memphis-badge capitalize ${INST_STATUS_COLORS[liveStatus] || ''}`}>
                            {liveStatus === 'telat' && <AlertTriangle size={10} className="inline mr-1" />}
                            {liveStatus === 'lunas' && <CheckCircle size={10} className="inline mr-1" />}
                            {INST_STATUS_LABELS[liveStatus] || liveStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Early Settlement Card */}
          {loan.status === 'disbursed' && canDisburseOrSettle && (
            <Card accentColor="#0F172A">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Zap className="text-brand-yellow" size={20} />
                    <h4 className="font-display font-black text-slate-900">Pelunasan Dipercepat</h4>
                  </div>
                  {settlementLoading ? (
                    <p className="text-sm font-bold text-slate-400">Menghitung total pelunasan...</p>
                  ) : settlement ? (
                    <div className="text-sm space-y-1">
                      <p className="font-bold text-slate-600">
                        Sisa Pokok: <span className="text-slate-900">{formatRupiah(settlement.remainingPrincipal)}</span>
                      </p>
                      <p className="font-bold text-slate-600">
                        Denda Pelunasan ({settlement.earlySettlementPenaltyRateText}):
                        <span className="text-rose-600 ml-1">{formatRupiah(settlement.earlySettlementPenalty)}</span>
                      </p>
                      <p className="font-display font-black text-slate-900 text-base">
                        Total Bayar: {formatRupiah(settlement.totalSettlementAmount)}
                      </p>
                    </div>
                  ) : null}
                </div>
                {settlement && (
                  <Button variant="navy" onClick={() => setSettleModal(true)}>
                    <Zap size={16} />
                    Lunaskan Sekarang
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Early Settlement Modal */}
      {settleModal && settlement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="memphis-card w-full max-w-sm bg-white animate-in zoom-in-95 duration-200">
            <div className="p-5 bg-slate-900 border-b-3 border-slate-900">
              <h3 className="text-lg font-display font-black text-white flex items-center gap-2">
                <Zap className="text-brand-yellow" size={18} />
                Konfirmasi Pelunasan Dipercepat
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 border-2 border-slate-900 bg-slate-50 rounded-lg space-y-2 text-sm font-bold">
                <div className="flex justify-between">
                  <span className="text-slate-500">Sisa Pokok</span>
                  <span>{formatRupiah(settlement.remainingPrincipal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Bunga Berjalan</span>
                  <span>{formatRupiah(settlement.elapsedUnpaidInterest)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Denda Keterlambatan</span>
                  <span className="text-rose-600">{formatRupiah(settlement.accruedLatePenalties)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Denda Pelunasan Awal</span>
                  <span className="text-rose-600">{formatRupiah(settlement.earlySettlementPenalty)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t-2 border-slate-300">
                  <span className="font-black text-slate-900">TOTAL BAYAR</span>
                  <span className="font-display font-black text-slate-900 text-base">{formatRupiah(settlement.totalSettlementAmount)}</span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-display font-bold text-slate-800 text-sm">Tanggal Pelunasan</label>
                <input type="date" value={settleDate} onChange={e => setSettleDate(e.target.value)} className="memphis-input" />
              </div>
              <div className="flex gap-3 justify-end pt-2 border-t-3 border-slate-900">
                <Button onClick={() => setSettleModal(false)} variant="white">Batal</Button>
                <Button onClick={handleEarlySettle} variant="navy" loading={actionLoading}>
                  <Zap size={15} />
                  Proses Pelunasan
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoanDetail;
