import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { api } from '../../services/api';
import DataTable from '../../components/ui/DataTable';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import FormInput from '../../components/forms/FormInput';
import SelectInput from '../../components/forms/SelectInput';
import CurrencyInput from '../../components/forms/CurrencyInput';
import Toast from '../../components/ui/Toast';
import { formatRupiah, formatDate } from '../../utils/format';
import { Search, Banknote, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

const paySchema = z.object({
  amountPaid: z.number({ required_error: 'Nominal harus diisi' }).positive('Nominal harus lebih dari 0'),
  penaltyPaid: z.number().min(0).default(0),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  paymentMethod: z.enum(['cash', 'transfer', 'debit'], { required_error: 'Metode pembayaran wajib dipilih' }),
  notes: z.string().optional(),
});

const STATUS_COLORS = {
  belum_bayar: 'bg-slate-100 text-slate-700',
  sebagian: 'bg-brand-yellow text-slate-900',
  lunas: 'bg-brand-mint text-slate-900',
  telat: 'bg-rose-100 text-rose-700 border-rose-900',
};

const STATUS_LABELS = {
  belum_bayar: 'Belum Bayar',
  sebagian: 'Sebagian',
  lunas: '✔ Lunas',
  telat: '⚠ Telat',
};

export const InstallmentsList = () => {
  const navigate = useNavigate();
  const [installments, setInstallments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState(null);
  const [payModal, setPayModal] = useState(null); // installment obj
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg, type = 'success') => setToast({ message: msg, type });

  const fetchInstallments = async (page = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/installments', { page, limit: 10, search, status: statusFilter });
      if (res.status === 'success') {
        setInstallments(res.data);
        setPagination(res.pagination);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchInstallments(1), 400);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  const {
    register, handleSubmit, control, reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(paySchema),
    defaultValues: {
      amountPaid: '',
      penaltyPaid: 0,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash',
      notes: '',
    },
  });

  const openPayModal = (inst) => {
    setPayModal(inst);
    reset({
      amountPaid: inst.remaining_amount,
      penaltyPaid: inst.calculatedPenalty || 0,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash',
      notes: '',
    });
  };

  const handlePay = async (data) => {
    setSubmitting(true);
    try {
      const res = await api.post(`/installments/${payModal.id}/pay`, data);
      if (res.status === 'success') {
        showToast(res.message);
        setPayModal(null);
        fetchInstallments(pagination.page);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const tableHeaders = [
    {
      key: 'installment_number', label: 'Angsuran Ke',
      render: (val, item) => (
        <div>
          <span className="font-display font-black text-slate-900">Ke-{val}</span>
          <p className="text-xs text-slate-500 font-bold">Pinjaman #{item.loan_id}</p>
        </div>
      )
    },
    {
      key: 'member_number', label: 'No. Anggota',
      render: (val) => <span className="font-display font-black">{val}</span>
    },
    { key: 'full_name', label: 'Nama Anggota' },
    {
      key: 'due_date', label: 'Jatuh Tempo',
      render: (val, item) => {
        const isOverdue = item.status !== 'lunas' && new Date(val) < new Date();
        return (
          <span className={`text-xs font-bold ${isOverdue ? 'text-rose-600' : 'text-slate-700'}`}>
            {isOverdue && <AlertTriangle size={11} className="inline mr-1" />}
            {formatDate(val)}
          </span>
        );
      }
    },
    {
      key: 'total_amount', label: 'Tagihan',
      render: (val) => <span className="font-bold">{formatRupiah(val)}</span>
    },
    {
      key: 'remaining_amount', label: 'Sisa Bayar',
      render: (val) => <span className={`font-display font-black ${val > 0 ? 'text-rose-600' : 'text-brand-mint'}`}>{formatRupiah(val)}</span>
    },
    {
      key: 'calculatedPenalty', label: 'Denda Aktif',
      render: (val) => val > 0 ? (
        <span className="font-bold text-orange-700">{formatRupiah(val)}</span>
      ) : <span className="text-slate-300">-</span>
    },
    {
      key: 'daysLate', label: 'Telat',
      render: (val) => val > 0 ? (
        <span className="memphis-badge bg-rose-100 text-rose-700 border-rose-900">{val} hari</span>
      ) : <span className="text-slate-300">-</span>
    },
    {
      key: 'status', label: 'Status',
      render: (val) => (
        <span className={`memphis-badge ${STATUS_COLORS[val] || ''}`}>
          {STATUS_LABELS[val] || val}
        </span>
      )
    },
    {
      key: 'actions', label: 'Aksi',
      render: (_, item) => (
        item.status !== 'lunas' ? (
          <button
            onClick={() => openPayModal(item)}
            className="px-3 py-1.5 border-2 border-slate-900 rounded bg-brand-mint text-slate-900 hover:bg-emerald-400 shadow-[2px_2px_0px_0px_#0F172A] transition-colors text-xs font-display font-black flex items-center gap-1.5"
          >
            <Banknote size={13} />
            Bayar
          </button>
        ) : (
          <span className="flex items-center gap-1 text-xs font-bold text-brand-mint">
            <CheckCircle size={14} />
            Lunas
          </span>
        )
      )
    }
  ];

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-3 border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-display font-black text-slate-900">Angsuran & Pembayaran</h2>
          <p className="text-sm font-bold text-slate-500 mt-1">Pantau dan proses pembayaran angsuran bulanan anggota, termasuk denda keterlambatan.</p>
        </div>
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
            <option value="belum_bayar">Belum Bayar</option>
            <option value="sebagian">Sebagian</option>
            <option value="telat">Jatuh Tempo / Telat</option>
            <option value="lunas">Lunas</option>
          </select>
        </div>
      </Card>

      <DataTable
        headers={tableHeaders} data={installments} loading={loading}
        emptyMessage="Tidak ada jadwal angsuran yang cocok dengan filter."
        pagination={{ page: pagination.page, totalPages: pagination.totalPages, onPageChange: fetchInstallments }}
      />

      {/* Pay Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="memphis-card w-full max-w-md bg-white overflow-hidden max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-5 bg-brand-mint border-b-3 border-slate-900">
              <h3 className="text-lg font-display font-black text-slate-900">
                Bayar Angsuran Ke-{payModal.installment_number}
              </h3>
              <p className="text-xs font-bold text-slate-700 mt-1">
                {payModal.full_name} ({payModal.member_number}) — Pinjaman #{payModal.loan_id}
              </p>
            </div>

            <form onSubmit={handleSubmit(handlePay)} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Info Summary Box */}
              <div className="p-4 border-2 border-slate-900 bg-slate-50 rounded-lg text-sm space-y-1.5 shadow-[2px_2px_0px_0px_#0F172A]">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-500">Total Tagihan</span>
                  <span className="text-slate-900">{formatRupiah(payModal.total_amount)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span className="text-slate-500">Sudah Dibayar</span>
                  <span className="text-emerald-700">{formatRupiah(payModal.paid_amount)}</span>
                </div>
                <div className="flex justify-between font-bold border-t-2 border-slate-200 pt-1.5">
                  <span className="text-slate-500">Sisa Tagihan</span>
                  <span className="font-display font-black text-rose-600">{formatRupiah(payModal.remaining_amount)}</span>
                </div>
                {payModal.calculatedPenalty > 0 && (
                  <div className="flex justify-between font-bold text-orange-700">
                    <span>Denda ({payModal.daysLate} hari)</span>
                    <span>{formatRupiah(payModal.calculatedPenalty)}</span>
                  </div>
                )}
              </div>

              <Controller
                name="amountPaid" control={control}
                render={({ field }) => (
                  <CurrencyInput label="Nominal Pembayaran" error={errors.amountPaid} {...field} />
                )}
              />

              {payModal.calculatedPenalty > 0 && (
                <Controller
                  name="penaltyPaid" control={control}
                  render={({ field }) => (
                    <CurrencyInput label="Denda Dibayar" error={errors.penaltyPaid} {...field} />
                  )}
                />
              )}

              <FormInput label="Tanggal Pembayaran" type="date"
                error={errors.paymentDate} {...register('paymentDate')} />

              <SelectInput label="Metode Pembayaran"
                options={[
                  { value: 'cash', label: 'Tunai (Cash)' },
                  { value: 'transfer', label: 'Transfer Bank' },
                  { value: 'debit', label: 'Debit / EDC' },
                ]}
                placeholder=""
                error={errors.paymentMethod} {...register('paymentMethod')} />

              <FormInput label="Keterangan (Opsional)" placeholder="Catatan pembayaran..."
                {...register('notes')} />

              <div className="flex gap-3 justify-end pt-4 border-t-3 border-slate-900">
                <Button onClick={() => setPayModal(null)} variant="white">Batal</Button>
                <Button type="submit" variant="mint" loading={submitting}>
                  <Banknote size={15} />
                  Catat Pembayaran
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstallmentsList;
