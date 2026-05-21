import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import { formatRupiah, formatDate } from '../../utils/format';
import { 
  Users, 
  PiggyBank, 
  HandCoins, 
  TrendingUp, 
  Calendar,
  AlertCircle,
  FileClock
} from 'lucide-react';

export const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/dashboard/summary');
        if (res.status === 'success') {
          setData(res.data);
        } else {
          throw new Error(res.message || 'Gagal memuat ringkasan data');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return <LoadingState message="Menghitung neraca keuangan koperasi..." />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  if (!data) return null;

  const { summary, recentTransactions } = data;

  const stats = [
    {
      title: user?.role === 'anggota' ? 'Status Keanggotaan' : 'Anggota Aktif',
      value: user?.role === 'anggota' 
        ? (user?.memberStatus === 'aktif' ? 'AKTIF' : 'PENDING') 
        : `${summary.totalMembers} Orang`,
      subtitle: user?.role === 'anggota' ? `ID: ${user.memberNumber || '-'}` : 'Warga terdaftar aktif',
      icon: <Users className="text-slate-900" size={24} />,
      color: '#FACC15', // Yellow
      hideForAnggota: false
    },
    {
      title: 'Total Simpanan',
      value: formatRupiah(summary.savings.total),
      subtitle: `Sukarela: ${formatRupiah(summary.savings.sukarela)}`,
      icon: <PiggyBank className="text-slate-900" size={24} />,
      color: '#34D399', // Mint
      hideForAnggota: false
    },
    {
      title: user?.role === 'anggota' ? 'Pinjaman Aktif Anda' : 'Total Outstanding Pinjaman',
      value: formatRupiah(summary.loans.activeOutstandingAmount),
      subtitle: `${summary.loans.activeCount} Akad aktif`,
      icon: <HandCoins className="text-slate-900" size={24} />,
      color: '#E0F2FE', // Blue accent
      hideForAnggota: false
    },
    {
      title: 'Perkiraan SHU Tahun Ini',
      value: formatRupiah(summary.estimatedShu),
      subtitle: 'Sisa Hasil Usaha berjalan',
      icon: <TrendingUp className="text-slate-900" size={24} />,
      color: '#FEE2E2', // Rose accent
      hideForAnggota: false
    }
  ];

  return (
    <div className="space-y-8">
      {/* Welcome banner inside dashboard */}
      <div className="memphis-card bg-brand-yellow p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-black text-slate-900">
            Halo, {user?.name}!
          </h2>
          <p className="text-sm font-bold text-slate-800 mt-1">
            {user?.role === 'anggota' 
              ? 'Selamat datang di portal keanggotaan Koperasi Simpan Pinjam Dana Sentra.' 
              : `Akses dashboard sebagai ${user?.role}. Pantau dan kelola keuangan koperasi dengan transparan.`}
          </p>
        </div>
        <div className="shrink-0 flex gap-2">
          <span className="memphis-badge bg-white font-display text-xs">
            Hari ini: {formatDate(new Date().toISOString().split('T')[0])}
          </span>
          <span className="memphis-badge bg-slate-900 text-white text-xs capitalize">
            Peran: {user?.role}
          </span>
        </div>
      </div>

      {/* Main stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s, idx) => (
          <Card key={idx} accentColor={s.color}>
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {s.title}
                </p>
                <h4 className="text-xl font-display font-black text-slate-900 tracking-tight">
                  {s.value}
                </h4>
                <p className="text-xs font-bold text-slate-600">
                  {s.subtitle}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg border-2 border-slate-900 bg-white flex items-center justify-center shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] shrink-0">
                {s.icon}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Middle dashboard row: Collection tracker and Recent audits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Collection Tracker Card */}
        <Card title="Target Penagihan Bulan Ini" className="lg:col-span-1">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-mint border-2 border-slate-900 flex items-center justify-center shadow-[2px_2px_0px_0px_#0F172A]">
                <Calendar className="text-slate-900" size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Periode Tagihan</p>
                <p className="font-bold text-sm text-slate-900">
                  {new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>

            {/* Metrics */}
            <div className="space-y-2 border-t-2 border-slate-100 pt-4">
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-500">Total Tagihan</span>
                <span className="font-black text-slate-900">{formatRupiah(summary.collections.dueThisMonth)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-500">Berhasil Ditagih</span>
                <span className="font-black text-brand-mint">{formatRupiah(summary.collections.collectedThisMonth)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-500">Sisa Tunggakan</span>
                <span className="font-black text-rose-600">
                  {formatRupiah(Math.max(0, summary.collections.dueThisMonth - summary.collections.collectedThisMonth))}
                </span>
              </div>
            </div>

            {/* Simple Progress Bar */}
            <div className="space-y-1.5 border-t-2 border-slate-100 pt-4">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-500">Rasio Kolektibilitas</span>
                <span className="text-slate-900">
                  {summary.collections.dueThisMonth > 0 
                    ? Math.round((summary.collections.collectedThisMonth / summary.collections.dueThisMonth) * 100)
                    : 0}%
                </span>
              </div>
              <div className="w-full h-5 rounded-full border-2 border-slate-900 bg-slate-100 p-0.5 overflow-hidden">
                <div 
                  className="h-full rounded-full bg-brand-mint border-r-2 border-slate-900 transition-all duration-500"
                  style={{ 
                    width: `${summary.collections.dueThisMonth > 0 
                      ? Math.min(100, Math.round((summary.collections.collectedThisMonth / summary.collections.dueThisMonth) * 100))
                      : 0}%` 
                  }}
                />
              </div>
            </div>

            {/* Overdue loans alert */}
            {summary.loans.overdueCount > 0 && (
              <div className="p-4 border-2 border-rose-900 bg-rose-50 rounded-lg flex items-start gap-3 shadow-[3px_3px_0px_0px_#EF4444]">
                <AlertCircle className="text-rose-600 shrink-0 mt-0.5" size={18} />
                <div className="text-xs">
                  <p className="font-black text-rose-800 uppercase tracking-wider">Perhatian</p>
                  <p className="font-bold text-rose-700 mt-1">
                    Terdapat {summary.loans.overdueCount} rekening pinjaman yang menunggak melewati jatuh tempo. Tindak lanjuti pembayaran segera!
                  </p>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Recent Transactions List */}
        <Card title="Aktivitas Keuangan Terbaru" className="lg:col-span-2">
          {recentTransactions.length === 0 ? (
            <div className="py-8 text-center text-slate-500 font-bold text-sm">
              Belum ada transaksi simpanan/angsuran terbaru.
            </div>
          ) : (
            <div className="space-y-4">
              {recentTransactions.map((tx, idx) => (
                <div 
                  key={idx} 
                  className="flex items-center justify-between p-4 border-2 border-slate-900 rounded-lg bg-slate-50 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg border-2 border-slate-900 flex items-center justify-center font-bold text-slate-900 shadow-[1px_1px_0px_0px_#0F172A] ${
                      tx.action === 'deposit' ? 'bg-brand-mint' : 'bg-brand-yellow'
                    }`}>
                      <FileClock size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900">
                        {tx.full_name}
                      </p>
                      <p className="text-xs font-bold text-slate-500 uppercase mt-0.5">
                        {tx.action === 'deposit' ? 'Setoran' : 'Penarikan'} - {tx.detail}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className={`text-sm font-black ${tx.action === 'deposit' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {tx.action === 'deposit' ? '+' : '-'} {formatRupiah(tx.amount)}
                    </p>
                    <p className="text-xxs font-bold text-slate-400 mt-0.5">
                      {formatDate(tx.date)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

      </div>
    </div>
  );
};

export default Dashboard;
