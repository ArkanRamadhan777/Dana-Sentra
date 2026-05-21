import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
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
import { PiggyBank, Search, Plus, ArrowDownLeft } from 'lucide-react';

const depositSchema = z.object({
  memberId: z.preprocess(Number, z.number().int().positive('Pilih anggota terlebih dahulu')),
  savingType: z.enum(['pokok', 'wajib', 'sukarela'], { required_error: 'Jenis simpanan wajib dipilih' }),
  amount: z.number({ required_error: 'Nominal harus diisi' }).positive('Nominal harus lebih dari 0'),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  notes: z.string().optional(),
});

const withdrawSchema = z.object({
  memberId: z.preprocess(Number, z.number().int().positive('Pilih anggota terlebih dahulu')),
  amount: z.number({ required_error: 'Nominal harus diisi' }).positive('Nominal harus lebih dari 0'),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  notes: z.string().optional(),
});

export const SavingsList = () => {
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const preselectedMemberId = urlParams.get('memberId') || '';

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingTx, setLoadingTx] = useState(true);
  const [accountPagination, setAccountPagination] = useState({ page: 1, totalPages: 1 });
  const [txPagination, setTxPagination] = useState({ page: 1, totalPages: 1 });
  const [searchAccounts, setSearchAccounts] = useState('');
  const [savingTypeFilter, setSavingTypeFilter] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('');
  const [activeTab, setActiveTab] = useState('accounts'); // 'accounts' | 'transactions'

  // Modal states
  const [depositModal, setDepositModal] = useState(false);
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => setToast({ message, type });

  const fetchAccounts = async (page = 1) => {
    setLoadingAccounts(true);
    try {
      const res = await api.get('/savings', { page, limit: 10, search: searchAccounts });
      if (res.status === 'success') {
        setAccounts(res.data);
        setAccountPagination(res.pagination);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingAccounts(false);
    }
  };

  const fetchTransactions = async (page = 1) => {
    setLoadingTx(true);
    try {
      const res = await api.get('/savings/transactions', {
        page, limit: 10,
        savingType: savingTypeFilter,
        transactionType: txTypeFilter,
      });
      if (res.status === 'success') {
        setTransactions(res.data);
        setTxPagination(res.pagination);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingTx(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchAccounts(1), 400);
    return () => clearTimeout(t);
  }, [searchAccounts]);

  useEffect(() => {
    fetchTransactions(1);
  }, [savingTypeFilter, txTypeFilter]);

  // Deposit form
  const depositForm = useForm({
    resolver: zodResolver(depositSchema),
    defaultValues: {
      memberId: preselectedMemberId,
      savingType: 'wajib',
      amount: '',
      transactionDate: new Date().toISOString().split('T')[0],
      notes: '',
    },
  });

  // Withdraw form
  const withdrawForm = useForm({
    resolver: zodResolver(withdrawSchema),
    defaultValues: {
      memberId: preselectedMemberId,
      amount: '',
      transactionDate: new Date().toISOString().split('T')[0],
      notes: '',
    },
  });

  const handleDeposit = async (data) => {
    setSubmitting(true);
    try {
      const res = await api.post('/savings/deposit', data);
      if (res.status === 'success') {
        showToast(res.message);
        setDepositModal(false);
        depositForm.reset();
        fetchAccounts(1);
        fetchTransactions(1);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (data) => {
    setSubmitting(true);
    try {
      const res = await api.post('/savings/withdraw', data);
      if (res.status === 'success') {
        showToast(res.message);
        setWithdrawModal(false);
        withdrawForm.reset();
        fetchAccounts(1);
        fetchTransactions(1);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const accountHeaders = [
    {
      key: 'member_number', label: 'No. Anggota',
      render: (val) => <span className="font-display font-black text-slate-900">{val}</span>
    },
    { key: 'full_name', label: 'Nama Anggota' },
    {
      key: 'pokok_balance', label: 'Pokok',
      render: (val) => <span className="font-bold">{formatRupiah(val)}</span>
    },
    {
      key: 'wajib_balance', label: 'Wajib',
      render: (val) => <span className="font-bold">{formatRupiah(val)}</span>
    },
    {
      key: 'sukarela_balance', label: 'Sukarela',
      render: (val) => <span className="font-bold">{formatRupiah(val)}</span>
    },
    {
      key: 'total_balance', label: 'Total Saldo',
      render: (val) => <span className="font-display font-black text-brand-mint">{formatRupiah(val)}</span>
    },
    {
      key: 'status', label: 'Status',
      render: (val) => (
        <span className={`memphis-badge capitalize ${val === 'aktif' ? 'bg-brand-mint' : 'bg-rose-100 text-rose-700 border-rose-900'}`}>
          {val}
        </span>
      )
    }
  ];

  const txHeaders = [
    {
      key: 'transaction_date', label: 'Tanggal',
      render: (val) => <span className="text-xs font-bold">{formatDate(val)}</span>
    },
    { key: 'member_number', label: 'No. Anggota' },
    { key: 'full_name', label: 'Nama Anggota' },
    {
      key: 'saving_type', label: 'Jenis Simpanan',
      render: (val) => (
        <span className={`memphis-badge capitalize ${
          val === 'pokok' ? 'bg-brand-yellow' :
          val === 'wajib' ? 'bg-brand-mint' : 'bg-slate-100'
        }`}>{val}</span>
      )
    },
    {
      key: 'transaction_type', label: 'Tipe',
      render: (val) => (
        <span className={`memphis-badge capitalize ${val === 'deposit' ? 'bg-emerald-100 text-emerald-800 border-emerald-900' : 'bg-rose-100 text-rose-700 border-rose-900'}`}>
          {val === 'deposit' ? '↑ Setor' : '↓ Tarik'}
        </span>
      )
    },
    {
      key: 'amount', label: 'Nominal',
      render: (val, item) => (
        <span className={`font-display font-black ${item.transaction_type === 'deposit' ? 'text-emerald-700' : 'text-rose-600'}`}>
          {item.transaction_type === 'deposit' ? '+' : '-'} {formatRupiah(val)}
        </span>
      )
    },
    { key: 'notes', label: 'Keterangan', render: (val) => <span className="text-xs text-slate-500">{val || '-'}</span> },
  ];

  const ModalShell = ({ title, onClose, children }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="memphis-card w-full max-w-md bg-white overflow-hidden max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
        <div className="p-5 bg-brand-yellow border-b-3 border-slate-900 flex justify-between items-center">
          <h3 className="text-lg font-display font-black text-slate-900">{title}</h3>
          <button onClick={onClose} className="font-bold text-slate-900 hover:text-rose-600 text-sm font-display cursor-pointer">Tutup (✖)</button>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-3 border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-display font-black text-slate-900">Simpanan Anggota</h2>
          <p className="text-sm font-bold text-slate-500 mt-1">Kelola rekening dan riwayat transaksi simpanan koperasi.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="mint" onClick={() => { depositForm.reset({ memberId: preselectedMemberId, savingType: 'wajib', amount: '', transactionDate: new Date().toISOString().split('T')[0], notes: '' }); setDepositModal(true); }}>
            <Plus size={16} /><span>Setor Simpanan</span>
          </Button>
          <Button variant="white" onClick={() => { withdrawForm.reset({ memberId: preselectedMemberId, amount: '', transactionDate: new Date().toISOString().split('T')[0], notes: '' }); setWithdrawModal(true); }}>
            <ArrowDownLeft size={16} /><span>Tarik Sukarela</span>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b-3 border-slate-900">
        {[['accounts', 'Rekening Simpanan'], ['transactions', 'Riwayat Transaksi']].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-5 py-2.5 font-display font-black text-sm border-3 border-b-0 rounded-t-lg transition-all cursor-pointer ${
              activeTab === key
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:border-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'accounts' && (
        <>
          <Card className="p-4">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 text-slate-400" size={18} />
              <input type="text" value={searchAccounts} onChange={e => setSearchAccounts(e.target.value)}
                className="memphis-input w-full pl-12"
                placeholder="Cari berdasarkan nama anggota atau nomor anggota..." />
            </div>
          </Card>
          <DataTable
            headers={accountHeaders} data={accounts} loading={loadingAccounts}
            emptyMessage="Tidak ada rekening simpanan yang ditemukan."
            pagination={{ page: accountPagination.page, totalPages: accountPagination.totalPages, onPageChange: fetchAccounts }}
          />
        </>
      )}

      {activeTab === 'transactions' && (
        <>
          <Card className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <select value={savingTypeFilter} onChange={e => setSavingTypeFilter(e.target.value)} className="memphis-input">
                <option value="">Semua Jenis Simpanan</option>
                <option value="pokok">Simpanan Pokok</option>
                <option value="wajib">Simpanan Wajib</option>
                <option value="sukarela">Simpanan Sukarela</option>
              </select>
              <select value={txTypeFilter} onChange={e => setTxTypeFilter(e.target.value)} className="memphis-input">
                <option value="">Setoran & Penarikan</option>
                <option value="deposit">Setoran</option>
                <option value="withdrawal">Penarikan</option>
              </select>
            </div>
          </Card>
          <DataTable
            headers={txHeaders} data={transactions} loading={loadingTx}
            emptyMessage="Tidak ada transaksi simpanan yang ditemukan."
            pagination={{ page: txPagination.page, totalPages: txPagination.totalPages, onPageChange: fetchTransactions }}
          />
        </>
      )}

      {/* Deposit Modal */}
      {depositModal && (
        <ModalShell title="Setor Simpanan Anggota" onClose={() => setDepositModal(false)}>
          <form onSubmit={depositForm.handleSubmit(handleDeposit)} className="space-y-4">
            <FormInput label="ID Anggota" type="number" placeholder="Masukkan ID Anggota"
              error={depositForm.formState.errors.memberId}
              {...depositForm.register('memberId')} />
            <SelectInput label="Jenis Simpanan"
              options={[
                { value: 'pokok', label: 'Simpanan Pokok (Rp 50.000 - sekali seumur hidup)' },
                { value: 'wajib', label: 'Simpanan Wajib (Rp 10.000/bulan)' },
                { value: 'sukarela', label: 'Simpanan Sukarela (bebas)' },
              ]}
              placeholder=""
              error={depositForm.formState.errors.savingType}
              {...depositForm.register('savingType')} />
            <Controller
              name="amount" control={depositForm.control}
              render={({ field }) => (
                <CurrencyInput label="Nominal Setoran" error={depositForm.formState.errors.amount} {...field} />
              )}
            />
            <FormInput label="Tanggal Transaksi" type="date"
              error={depositForm.formState.errors.transactionDate}
              {...depositForm.register('transactionDate')} />
            <FormInput label="Keterangan (Opsional)" placeholder="Catatan tambahan..."
              {...depositForm.register('notes')} />
            <div className="flex gap-3 justify-end pt-4 border-t-3 border-slate-900">
              <Button onClick={() => setDepositModal(false)} variant="white">Batal</Button>
              <Button type="submit" variant="mint" loading={submitting}>Simpan Setoran</Button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Withdraw Modal */}
      {withdrawModal && (
        <ModalShell title="Tarik Simpanan Sukarela" onClose={() => setWithdrawModal(false)}>
          <div className="p-3 border-2 border-slate-900 bg-brand-yellow rounded-lg text-xs font-bold shadow-[2px_2px_0px_0px_#0F172A] mb-4">
            ⚠ Penarikan hanya berlaku untuk simpanan sukarela. Saldo minimum yang harus tersisa adalah <strong>Rp 20.000</strong>.
          </div>
          <form onSubmit={withdrawForm.handleSubmit(handleWithdraw)} className="space-y-4">
            <FormInput label="ID Anggota" type="number" placeholder="Masukkan ID Anggota"
              error={withdrawForm.formState.errors.memberId}
              {...withdrawForm.register('memberId')} />
            <Controller
              name="amount" control={withdrawForm.control}
              render={({ field }) => (
                <CurrencyInput label="Nominal Penarikan" error={withdrawForm.formState.errors.amount} {...field} />
              )}
            />
            <FormInput label="Tanggal Transaksi" type="date"
              error={withdrawForm.formState.errors.transactionDate}
              {...withdrawForm.register('transactionDate')} />
            <FormInput label="Keterangan (Opsional)" placeholder="Alasan penarikan..."
              {...withdrawForm.register('notes')} />
            <div className="flex gap-3 justify-end pt-4 border-t-3 border-slate-900">
              <Button onClick={() => setWithdrawModal(false)} variant="white">Batal</Button>
              <Button type="submit" variant="yellow" loading={submitting}>Proses Penarikan</Button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export default SavingsList;
