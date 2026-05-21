import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { api } from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import FormInput from '../../components/forms/FormInput';
import SelectInput from '../../components/forms/SelectInput';
import CurrencyInput from '../../components/forms/CurrencyInput';
import Toast from '../../components/ui/Toast';
import { formatRupiah } from '../../utils/format';
import { ArrowLeft, Calculator, Send, AlertCircle } from 'lucide-react';

const loanSchema = z.object({
  memberId: z.preprocess(Number, z.number().int().positive('ID Anggota harus diisi')),
  amount: z.number({ required_error: 'Jumlah pinjaman harus diisi' }).positive('Jumlah harus lebih dari 0'),
  tenorMonths: z.preprocess(Number, z.number().refine(v => [3, 6, 12].includes(v), 'Pilih tenor 3, 6, atau 12 bulan')),
  interestRate: z.preprocess(Number, z.number().min(1, 'Bunga minimal 1%').max(2, 'Bunga maksimal 2%')),
  guarantorName: z.string().min(1, 'Nama penjamin wajib diisi'),
  guarantorNik: z.string().length(16, 'NIK penjamin harus 16 digit').regex(/^\d+$/, 'NIK hanya boleh angka'),
  guarantorPhone: z.string().min(10, 'Nomor HP penjamin minimal 10 digit'),
  guarantorRelationship: z.string().min(1, 'Hubungan dengan penjamin wajib diisi'),
  purpose: z.string().optional(),
});

export const LoanApplicationForm = () => {
  const navigate = useNavigate();
  const [simulation, setSimulation] = useState(null);
  const [simLoading, setSimLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => setToast({ message, type });

  const {
    register, handleSubmit, control, watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loanSchema),
    defaultValues: {
      memberId: '',
      amount: '',
      tenorMonths: 12,
      interestRate: 1.5,
      guarantorName: '',
      guarantorNik: '',
      guarantorPhone: '',
      guarantorRelationship: '',
      purpose: '',
    },
  });

  const watchAmount = watch('amount');
  const watchTenor = watch('tenorMonths');
  const watchRate = watch('interestRate');

  // Auto-simulate whenever the key params change
  useEffect(() => {
    if (watchAmount && watchTenor && watchRate) {
      const amount = Number(watchAmount);
      const tenor = Number(watchTenor);
      const rate = Number(watchRate);
      if (amount > 0 && [3, 6, 12].includes(tenor) && rate >= 1 && rate <= 2) {
        const t = setTimeout(() => runSimulation(amount, tenor, rate), 600);
        return () => clearTimeout(t);
      }
    }
    setSimulation(null);
  }, [watchAmount, watchTenor, watchRate]);

  const runSimulation = async (amount, tenorMonths, interestRate) => {
    setSimLoading(true);
    try {
      const res = await api.post('/loans/simulate', { amount, tenorMonths, interestRate });
      if (res.status === 'success') setSimulation(res.data);
    } catch (err) {
      // Silent fail for simulation
    } finally {
      setSimLoading(false);
    }
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const res = await api.post('/loans/apply', data);
      if (res.status === 'success') {
        showToast(res.message);
        setTimeout(() => navigate('/loans'), 1500);
      }
    } catch (err) {
      showToast(err.message || 'Gagal mengajukan pinjaman', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b-3 border-slate-900 pb-5">
        <button onClick={() => navigate('/loans')} className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors">
          <ArrowLeft size={18} />
          Kembali ke Daftar Pinjaman
        </button>
        <div className="sm:ml-auto">
          <h2 className="text-3xl font-display font-black text-slate-900">Pengajuan Pinjaman Baru</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-3 space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Data Peminjam */}
            <Card title="Data Peminjam">
              <div className="space-y-4">
                <FormInput
                  label="ID Anggota" type="number"
                  placeholder="Masukkan ID Anggota"
                  error={errors.memberId}
                  {...register('memberId')}
                />
                <FormInput
                  label="Tujuan Pinjaman (Opsional)"
                  placeholder="Contoh: Modal usaha, renovasi rumah, dll."
                  error={errors.purpose}
                  {...register('purpose')}
                />
              </div>
            </Card>

            {/* Parameter Pinjaman */}
            <Card title="Parameter Pinjaman">
              <div className="space-y-4">
                <Controller
                  name="amount" control={control}
                  render={({ field }) => (
                    <CurrencyInput label="Jumlah Pinjaman" error={errors.amount} {...field} />
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <SelectInput
                    label="Tenor (Bulan)"
                    options={[
                      { value: '3', label: '3 Bulan' },
                      { value: '6', label: '6 Bulan' },
                      { value: '12', label: '12 Bulan' },
                    ]}
                    placeholder=""
                    error={errors.tenorMonths}
                    {...register('tenorMonths')}
                  />
                  <SelectInput
                    label="Suku Bunga (%/Bln)"
                    options={[
                      { value: '1', label: '1% per bulan' },
                      { value: '1.5', label: '1.5% per bulan' },
                      { value: '2', label: '2% per bulan' },
                    ]}
                    placeholder=""
                    error={errors.interestRate}
                    {...register('interestRate')}
                  />
                </div>
              </div>
            </Card>

            {/* Data Penjamin */}
            <Card title="Data Penjamin (Guarantor)">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormInput
                    label="Nama Penjamin"
                    placeholder="Nama lengkap penjamin"
                    error={errors.guarantorName}
                    {...register('guarantorName')}
                  />
                  <FormInput
                    label="NIK Penjamin" maxLength={16}
                    placeholder="16 digit NIK"
                    error={errors.guarantorNik}
                    {...register('guarantorNik')}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormInput
                    label="No. HP Penjamin"
                    placeholder="Nomor handphone aktif"
                    error={errors.guarantorPhone}
                    {...register('guarantorPhone')}
                  />
                  <FormInput
                    label="Hubungan dengan Peminjam"
                    placeholder="Contoh: Suami, Saudara, Tetangga"
                    error={errors.guarantorRelationship}
                    {...register('guarantorRelationship')}
                  />
                </div>
              </div>
            </Card>

            {/* Submit Button */}
            <div className="flex gap-3 justify-end">
              <Button onClick={() => navigate('/loans')} variant="white">Batal</Button>
              <Button type="submit" variant="navy" loading={submitting}>
                <Send size={16} />
                Ajukan Pinjaman
              </Button>
            </div>
          </form>
        </div>

        {/* Simulation Panel (sticky on desktop) */}
        <div className="lg:col-span-2">
          <div className="sticky top-6 space-y-4">
            <Card accentColor="#FACC15" title="Simulasi Angsuran">
              {simLoading ? (
                <div className="py-8 text-center">
                  <div className="inline-block animate-spin w-8 h-8 border-4 border-slate-900 border-t-brand-mint rounded-full" />
                  <p className="text-sm font-bold text-slate-500 mt-3">Menghitung simulasi...</p>
                </div>
              ) : simulation ? (
                <div className="space-y-3">
                  {[
                    { label: 'Pokok Pinjaman', val: formatRupiah(simulation.principal) },
                    { label: 'Angsuran Pokok/Bln', val: formatRupiah(simulation.monthlyPrincipal) },
                    { label: 'Bunga Flat/Bln', val: formatRupiah(simulation.monthlyInterest), note: `${simulation.interestRate}% dari pokok` },
                    { label: 'Total Angsuran/Bln', val: formatRupiah(simulation.monthlyInstallment), highlight: true },
                    { label: 'Tenor', val: `${simulation.tenorMonths} Bulan` },
                    { label: 'Total Kewajiban', val: formatRupiah(simulation.totalPayable), highlight: true, big: true },
                  ].map(({ label, val, note, highlight, big }) => (
                    <div
                      key={label}
                      className={`flex justify-between items-center p-3 rounded-lg ${highlight ? 'bg-slate-900 text-white border-2 border-slate-900' : 'border-2 border-slate-200 bg-slate-50'}`}
                    >
                      <span className={`text-xs font-bold uppercase tracking-wider ${highlight ? 'text-slate-400' : 'text-slate-500'}`}>
                        {label}
                        {note && <span className="block normal-case text-slate-500 mt-0.5">{note}</span>}
                      </span>
                      <span className={`font-display font-black ${big ? 'text-lg text-brand-mint' : highlight ? 'text-white' : 'text-slate-900'}`}>{val}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center space-y-3">
                  <Calculator className="mx-auto text-slate-300" size={40} />
                  <p className="text-sm font-bold text-slate-400">
                    Masukkan jumlah, tenor, dan suku bunga untuk melihat simulasi angsuran.
                  </p>
                </div>
              )}
            </Card>

            {/* Rules reminder */}
            <div className="p-4 border-2 border-slate-900 bg-brand-yellow rounded-lg shadow-[3px_3px_0px_0px_#0F172A]">
              <p className="text-xs font-black text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
                <AlertCircle size={14} /> Persyaratan Pinjaman
              </p>
              <ul className="text-xs font-bold text-slate-800 space-y-1 list-disc list-inside">
                <li>Masa keanggotaan minimal sesuai kebijakan</li>
                <li>Tidak sedang memiliki pinjaman aktif</li>
                <li>Batas pinjaman = Simpanan × Multiplier (atau nilai tetap)</li>
                <li>Simpanan Pokok & Wajib harus sudah disetor</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoanApplicationForm;
