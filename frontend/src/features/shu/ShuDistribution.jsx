import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import Toast from '../../components/ui/Toast';
import { formatRupiah } from '../../utils/format';
import { Calculator, Send, Download, TrendingUp, Users, RefreshCw } from 'lucide-react';

export const ShuDistribution = () => {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(String(currentYear));
  const [totalShu, setTotalShu] = useState('');
  const [preview, setPreview] = useState(null);
  const [history, setHistory] = useState([]);
  const [calculating, setCalculating] = useState(false);
  const [distributing, setDistributing] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [toast, setToast] = useState(null);
  const [confirmDistribute, setConfirmDistribute] = useState(false);

  const showToast = (msg, type = 'success') => setToast({ message: msg, type });

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/shu');
      if (res.status === 'success') setHistory(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleCalculate = async () => {
    const numYear = parseInt(year);
    const numShu = parseFloat(totalShu);

    if (!numYear || !numShu || numShu <= 0) {
      return showToast('Tahun dan total SHU harus diisi dengan benar', 'error');
    }

    setCalculating(true);
    setPreview(null);
    try {
      const res = await api.post('/shu/calculate', { year: numYear, totalShu: numShu });
      if (res.status === 'success') setPreview(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCalculating(false);
    }
  };

  const handleDistribute = async () => {
    if (!preview) return;
    setDistributing(true);
    try {
      const payload = {
        year: preview.year,
        totalShu: preview.totalShu,
        distributions: preview.distributions.map(d => ({
          memberId: d.memberId,
          savingsPortion: d.savingsPortion,
          loansPortion: d.loansPortion,
          totalReceived: d.totalReceived,
        })),
      };
      const res = await api.post('/shu/distribute', payload);
      if (res.status === 'success') {
        showToast(res.message);
        setPreview(null);
        setConfirmDistribute(false);
        setTotalShu('');
        fetchHistory();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDistributing(false);
    }
  };

  const downloadCSV = () => {
    if (!preview) return;
    const headers = ['No Anggota', 'Nama', 'Simpanan', 'Pembayaran Cicilan', 'Bagian Simpanan', 'Bagian Pinjaman', 'Total Diterima'];
    const rows = preview.distributions.map(d => [
      d.memberNumber, d.fullName,
      d.memberSavings, d.memberRepayments,
      d.savingsPortion, d.loansPortion, d.totalReceived,
    ]);
    const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SHU_${preview.year}_distribusi.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-3 border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-display font-black text-slate-900">Sisa Hasil Usaha (SHU)</h2>
          <p className="text-sm font-bold text-slate-500 mt-1">
            Hitung dan distribusikan SHU tahunan kepada seluruh anggota aktif berdasarkan kontribusi simpanan dan pinjaman.
          </p>
        </div>
      </div>

      {/* Calculator Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card accentColor="#FACC15" title="Kalkulator SHU" className="lg:col-span-1">
          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-display font-bold text-slate-800 text-sm">Tahun Buku</label>
              <input
                type="number"
                value={year}
                onChange={e => setYear(e.target.value)}
                min="2000" max="2100"
                className="memphis-input"
                placeholder="Tahun"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-display font-bold text-slate-800 text-sm">Total SHU yang Dibagikan</label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 font-display font-bold text-slate-900 border-r-2 border-slate-300 pr-2 select-none">Rp</span>
                <input
                  type="number"
                  value={totalShu}
                  onChange={e => setTotalShu(e.target.value)}
                  className="memphis-input w-full pl-12"
                  placeholder="0"
                  min="0"
                />
              </div>
            </div>

            <div className="p-3 border-2 border-slate-900 bg-slate-50 rounded-lg text-xs font-bold text-slate-600 shadow-[2px_2px_0px_0px_#0F172A]">
              <p className="font-black text-slate-900 mb-1">📊 Formula SHU Dana Sentra</p>
              <p>50% berdasarkan <strong>porsi simpanan</strong> (Pokok + Wajib)</p>
              <p>50% berdasarkan <strong>total angsuran</strong> yang dibayar pada tahun buku</p>
            </div>

            <Button variant="yellow" onClick={handleCalculate} loading={calculating} className="w-full justify-center">
              <Calculator size={16} />
              Hitung Distribusi SHU
            </Button>
          </div>
        </Card>

        {/* Preview Table */}
        <div className="lg:col-span-2">
          {calculating ? (
            <Card><LoadingState message="Menghitung distribusi SHU untuk seluruh anggota..." /></Card>
          ) : preview ? (
            <Card>
              {/* Summary header */}
              <div className="flex flex-wrap gap-4 mb-5 pb-4 border-b-2 border-dashed border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-brand-yellow border-2 border-slate-900 flex items-center justify-center">
                    <TrendingUp size={16} className="text-slate-900" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Total SHU</p>
                    <p className="font-display font-black text-slate-900">{formatRupiah(preview.totalShu)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-brand-mint border-2 border-slate-900 flex items-center justify-center">
                    <Users size={16} className="text-slate-900" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Anggota</p>
                    <p className="font-display font-black text-slate-900">{preview.distributions.length} Orang</p>
                  </div>
                </div>
              </div>

              {/* Distribution Table */}
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-slate-900 text-white font-display">
                      {['No', 'Nama', 'Bagian Simpanan', 'Bagian Pinjaman', 'Total Diterima'].map(h => (
                        <th key={h} className="px-3 py-2.5 font-bold tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.distributions.map((d, idx) => (
                      <tr key={d.memberId} className="hover:bg-slate-50 transition-colors">
                        <td className="px-3 py-2 font-bold text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-2">
                          <p className="font-bold text-slate-900">{d.fullName}</p>
                          <p className="text-slate-400">{d.memberNumber}</p>
                        </td>
                        <td className="px-3 py-2 font-bold text-brand-mint">{formatRupiah(d.savingsPortion)}</td>
                        <td className="px-3 py-2 font-bold text-blue-600">{formatRupiah(d.loansPortion)}</td>
                        <td className="px-3 py-2 font-display font-black text-slate-900">{formatRupiah(d.totalReceived)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-4 mt-4 border-t-3 border-slate-900 justify-between">
                <Button variant="white" onClick={downloadCSV}>
                  <Download size={15} />
                  Unduh CSV
                </Button>
                <Button variant="navy" onClick={() => setConfirmDistribute(true)}>
                  <Send size={15} />
                  Distribusikan SHU
                </Button>
              </div>
            </Card>
          ) : (
            <Card>
              <div className="py-16 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full border-3 border-slate-900 bg-brand-yellow flex items-center justify-center shadow-[4px_4px_0px_0px_#0F172A]">
                  <Calculator size={28} className="text-slate-900" />
                </div>
                <p className="text-base font-display font-black text-slate-900">Kalkulator SHU Koperasi</p>
                <p className="text-sm font-bold text-slate-500 max-w-xs mx-auto">
                  Masukkan tahun buku dan total SHU, lalu klik "Hitung" untuk melihat tabel distribusi per anggota.
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* SHU History */}
      <Card title="Riwayat Distribusi SHU">
        {loadingHistory ? (
          <LoadingState message="Memuat riwayat SHU..." />
        ) : history.length === 0 ? (
          <p className="text-center text-sm font-bold text-slate-400 py-6">Belum ada distribusi SHU yang tercatat.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-display text-xs">
                  {['Tahun', 'No. Anggota', 'Nama', 'Bagian Simpanan', 'Bagian Pinjaman', 'Total Diterima', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 font-bold tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-100">
                {history.map(row => (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-display font-black text-slate-900">{row.year}</td>
                    <td className="px-4 py-3 font-bold text-sm">{row.member_number}</td>
                    <td className="px-4 py-3 text-sm font-bold">{row.full_name}</td>
                    <td className="px-4 py-3 text-sm font-bold text-brand-mint">{formatRupiah(row.savings_portion)}</td>
                    <td className="px-4 py-3 text-sm font-bold text-blue-600">{formatRupiah(row.loans_portion)}</td>
                    <td className="px-4 py-3 font-display font-black">{formatRupiah(row.total_received)}</td>
                    <td className="px-4 py-3">
                      <span className="memphis-badge bg-brand-mint capitalize">{row.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Confirm Distribute Modal */}
      {confirmDistribute && preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="memphis-card w-full max-w-sm bg-white animate-in zoom-in-95 duration-200">
            <div className="p-5 bg-slate-900 border-b-3 border-slate-900">
              <h3 className="text-lg font-display font-black text-white">Konfirmasi Distribusi SHU</h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 border-2 border-brand-yellow bg-brand-yellow/20 rounded-lg text-sm font-bold text-slate-900 space-y-1">
                <p>⚠ <strong>Tindakan ini tidak dapat dibatalkan.</strong></p>
                <p>SHU senilai <strong>{formatRupiah(preview.totalShu)}</strong> untuk tahun <strong>{preview.year}</strong> akan dibagikan kepada <strong>{preview.distributions.length} anggota</strong> dan otomatis dikreditkan ke rekening simpanan sukarela mereka.</p>
              </div>
              <div className="flex gap-3 justify-end">
                <Button onClick={() => setConfirmDistribute(false)} variant="white">Batal</Button>
                <Button onClick={handleDistribute} variant="navy" loading={distributing}>
                  <Send size={15} />
                  Ya, Distribusikan
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShuDistribution;
