import React, { useState } from 'react';
import { api } from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import Toast from '../../components/ui/Toast';
import { formatRupiah, formatDate, formatDateTime } from '../../utils/format';
import { FileDown, Search, RefreshCw } from 'lucide-react';

const REPORT_TYPES = [
  { key: 'savings', label: 'Laporan Simpanan' },
  { key: 'loans', label: 'Laporan Pinjaman' },
  { key: 'payments', label: 'Laporan Pembayaran' },
  { key: 'penalties', label: 'Laporan Denda' },
];

const SAVINGS_COLS = [
  { key: 'transaction_date', label: 'Tanggal', render: v => formatDate(v) },
  { key: 'member_number', label: 'No. Anggota' },
  { key: 'full_name', label: 'Nama Anggota' },
  { key: 'saving_type', label: 'Jenis Simpanan', render: v => <span className="capitalize font-bold">{v}</span> },
  { key: 'transaction_type', label: 'Tipe', render: v => <span className={`memphis-badge capitalize ${v === 'deposit' ? 'bg-brand-mint' : 'bg-rose-100 text-rose-700 border-rose-900'}`}>{v === 'deposit' ? 'Setor' : 'Tarik'}</span> },
  { key: 'amount', label: 'Nominal', render: v => formatRupiah(v) },
  { key: 'notes', label: 'Keterangan' },
  { key: 'operator_name', label: 'Operator' },
];

const LOANS_COLS = [
  { key: 'applied_date', label: 'Tgl. Pengajuan', render: v => formatDate(v) },
  { key: 'member_number', label: 'No. Anggota' },
  { key: 'full_name', label: 'Nama Anggota' },
  { key: 'amount', label: 'Pokok', render: v => formatRupiah(v) },
  { key: 'tenor_months', label: 'Tenor', render: v => `${v} Bln` },
  { key: 'monthly_installment', label: 'Angsuran/Bln', render: v => formatRupiah(v) },
  { key: 'status', label: 'Status', render: v => <span className="memphis-badge capitalize bg-slate-100">{v}</span> },
  { key: 'operator_name', label: 'Operator' },
];

const PAYMENTS_COLS = [
  { key: 'payment_date', label: 'Tanggal Bayar', render: v => formatDate(v) },
  { key: 'member_number', label: 'No. Anggota' },
  { key: 'full_name', label: 'Nama Anggota' },
  { key: 'installment_number', label: 'Angsuran Ke', render: v => `Ke-${v}` },
  { key: 'amount_paid', label: 'Nominal Bayar', render: v => <span className="font-bold text-emerald-700">{formatRupiah(v)}</span> },
  { key: 'penalty_paid', label: 'Denda Bayar', render: v => v > 0 ? <span className="font-bold text-orange-600">{formatRupiah(v)}</span> : '-' },
  { key: 'payment_method', label: 'Metode', render: v => <span className="memphis-badge capitalize bg-slate-100">{v}</span> },
  { key: 'operator_name', label: 'Operator' },
];

const PENALTIES_COLS = [
  { key: 'calculation_date', label: 'Tgl. Hitung', render: v => formatDate(v) },
  { key: 'member_number', label: 'No. Anggota' },
  { key: 'full_name', label: 'Nama Anggota' },
  { key: 'loan_id', label: 'ID Pinjaman', render: v => `#${v}` },
  { key: 'installment_number', label: 'Angsuran Ke', render: v => `Ke-${v}` },
  { key: 'due_date', label: 'Jatuh Tempo', render: v => formatDate(v) },
  { key: 'days_late', label: 'Hari Telat', render: v => <span className="font-bold text-rose-600">{v} hari</span> },
  { key: 'amount', label: 'Total Denda', render: v => <span className="font-bold text-rose-700">{formatRupiah(v)}</span> },
  { key: 'status', label: 'Status', render: v => <span className={`memphis-badge capitalize ${v === 'paid' ? 'bg-brand-mint' : 'bg-rose-100 text-rose-700 border-rose-900'}`}>{v === 'paid' ? 'Dibayar' : 'Belum Bayar'}</span> },
];

const COLS_MAP = { savings: SAVINGS_COLS, loans: LOANS_COLS, payments: PAYMENTS_COLS, penalties: PENALTIES_COLS };

export const Reports = () => {
  const [activeReport, setActiveReport] = useState('savings');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [filters, setFilters] = useState({
    startDate: '', endDate: '',
    savingType: '', transactionType: '',
    status: '', paymentMethod: '',
  });

  const showToast = (msg, type = 'success') => setToast({ message: msg, type });

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const fetchReport = async () => {
    setLoading(true);
    setReportData([]);
    try {
      const params = { startDate: filters.startDate, endDate: filters.endDate };
      if (activeReport === 'savings') {
        if (filters.savingType) params.savingType = filters.savingType;
        if (filters.transactionType) params.transactionType = filters.transactionType;
      } else if (activeReport === 'loans') {
        if (filters.status) params.status = filters.status;
      } else if (activeReport === 'payments') {
        if (filters.paymentMethod) params.paymentMethod = filters.paymentMethod;
      } else if (activeReport === 'penalties') {
        if (filters.status) params.status = filters.status;
      }

      const res = await api.get(`/reports/${activeReport}`, params);
      if (res.status === 'success') setReportData(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    if (reportData.length === 0) return;
    const cols = COLS_MAP[activeReport];
    const headers = cols.map(c => c.label);
    const rows = reportData.map(row =>
      cols.map(c => {
        const v = row[c.key];
        return v !== null && v !== undefined ? String(v) : '';
      })
    );
    const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_${activeReport}_DanaSentra.csv`;
    link.click();
  };

  const cols = COLS_MAP[activeReport];

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-3 border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-display font-black text-slate-900">Laporan Koperasi</h2>
          <p className="text-sm font-bold text-slate-500 mt-1">
            Ekspor dan analisa data simpanan, pinjaman, pembayaran, dan denda.
          </p>
        </div>
        {reportData.length > 0 && (
          <Button variant="white" onClick={downloadCSV}>
            <FileDown size={16} />
            Unduh CSV ({reportData.length} baris)
          </Button>
        )}
      </div>

      {/* Report Type Tabs */}
      <div className="flex flex-wrap gap-2 border-b-3 border-slate-900">
        {REPORT_TYPES.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => { setActiveReport(key); setReportData([]); }}
            className={`px-5 py-2.5 font-display font-black text-sm border-3 border-b-0 rounded-t-lg transition-all cursor-pointer ${
              activeReport === key
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:border-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-display font-bold text-slate-800 text-sm">Dari Tanggal</label>
            <input type="date" value={filters.startDate} onChange={e => handleFilterChange('startDate', e.target.value)} className="memphis-input" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-display font-bold text-slate-800 text-sm">Sampai Tanggal</label>
            <input type="date" value={filters.endDate} onChange={e => handleFilterChange('endDate', e.target.value)} className="memphis-input" />
          </div>

          {activeReport === 'savings' && (
            <>
              <select value={filters.savingType} onChange={e => handleFilterChange('savingType', e.target.value)} className="memphis-input">
                <option value="">Semua Jenis Simpanan</option>
                <option value="pokok">Pokok</option>
                <option value="wajib">Wajib</option>
                <option value="sukarela">Sukarela</option>
              </select>
              <select value={filters.transactionType} onChange={e => handleFilterChange('transactionType', e.target.value)} className="memphis-input">
                <option value="">Setoran & Penarikan</option>
                <option value="deposit">Setoran</option>
                <option value="withdrawal">Penarikan</option>
              </select>
            </>
          )}

          {activeReport === 'loans' && (
            <select value={filters.status} onChange={e => handleFilterChange('status', e.target.value)} className="memphis-input">
              <option value="">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="approved">Disetujui</option>
              <option value="disbursed">Berjalan</option>
              <option value="completed">Lunas</option>
              <option value="rejected">Ditolak</option>
            </select>
          )}

          {activeReport === 'payments' && (
            <select value={filters.paymentMethod} onChange={e => handleFilterChange('paymentMethod', e.target.value)} className="memphis-input">
              <option value="">Semua Metode</option>
              <option value="cash">Tunai</option>
              <option value="transfer">Transfer</option>
              <option value="debit">Debit / EDC</option>
            </select>
          )}

          {activeReport === 'penalties' && (
            <select value={filters.status} onChange={e => handleFilterChange('status', e.target.value)} className="memphis-input">
              <option value="">Semua Status Denda</option>
              <option value="unpaid">Belum Dibayar</option>
              <option value="paid">Sudah Dibayar</option>
            </select>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <Button variant="yellow" onClick={fetchReport} loading={loading}>
            <Search size={16} />
            Tampilkan Laporan
          </Button>
        </div>
      </Card>

      {/* Report Result */}
      {loading ? (
        <Card><LoadingState message="Memuat data laporan dari basis data..." /></Card>
      ) : reportData.length > 0 ? (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-bold text-slate-600">
              Menampilkan <strong>{reportData.length}</strong> baris data
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-display">
                  {cols.map(c => (
                    <th key={c.key} className="px-4 py-3 text-xs font-bold tracking-wider whitespace-nowrap">{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-100">
                {reportData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    {cols.map(c => (
                      <td key={c.key} className="px-4 py-3 text-sm whitespace-nowrap font-medium text-slate-700">
                        {c.render ? c.render(row[c.key], row) : (row[c.key] !== null && row[c.key] !== undefined ? String(row[c.key]) : '-')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : reportData.length === 0 && !loading ? (
        <Card>
          <div className="py-12 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full border-3 border-slate-900 bg-slate-100 flex items-center justify-center shadow-[4px_4px_0px_0px_#0F172A]">
              <Search size={28} className="text-slate-400" />
            </div>
            <p className="text-base font-display font-black text-slate-500">Data laporan belum dimuat</p>
            <p className="text-sm font-bold text-slate-400">Atur filter dan klik "Tampilkan Laporan" untuk mulai.</p>
          </div>
        </Card>
      ) : null}
    </div>
  );
};

export default Reports;
