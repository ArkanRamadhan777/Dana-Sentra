import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import { formatRupiah, formatDate } from '../../utils/format';
import {
  ArrowLeft, User, MapPin, Phone, Mail, Calendar,
  PiggyBank, HandCoins, BadgeCheck, BadgeX
} from 'lucide-react';

export const MemberDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [memberRes, loanRes] = await Promise.all([
          api.get(`/members/${id}`),
          api.get('/loans', { memberId: id, limit: 20 })
        ]);
        if (memberRes.status === 'success') setMember(memberRes.data);
        if (loanRes.status === 'success') setLoans(loanRes.data);
      } catch (err) {
        setError(err.message || 'Gagal memuat detail anggota');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) return <LoadingState message="Memuat buku anggota..." />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!member) return null;

  const totalSavings = (member.pokok_balance || 0) + (member.wajib_balance || 0) + (member.sukarela_balance || 0);

  const statusBadge = member.status === 'aktif'
    ? <span className="memphis-badge bg-brand-mint flex items-center gap-1"><BadgeCheck size={12} />Aktif</span>
    : <span className="memphis-badge bg-rose-100 text-rose-700 border-rose-900 flex items-center gap-1"><BadgeX size={12} />Nonaktif</span>;

  const loanStatusColor = {
    pending: 'bg-brand-yellow text-slate-900',
    approved: 'bg-blue-100 text-blue-800 border-blue-900',
    disbursed: 'bg-brand-mint text-slate-900',
    completed: 'bg-slate-200 text-slate-700',
    rejected: 'bg-rose-100 text-rose-700 border-rose-900',
    defaulted: 'bg-orange-100 text-orange-800 border-orange-900',
  };

  const loanStatusLabel = {
    pending: 'Menunggu', approved: 'Disetujui', disbursed: 'Berjalan',
    completed: 'Lunas', rejected: 'Ditolak', defaulted: 'Macet',
  };

  return (
    <div className="space-y-6">
      {/* Back button + Title */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b-3 border-slate-900 pb-5">
        <button
          onClick={() => navigate('/members')}
          className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft size={18} />
          Kembali ke Daftar Anggota
        </button>
        <div className="sm:ml-auto flex items-center gap-3">
          {statusBadge}
          <span className="font-display font-black text-xl text-slate-900">{member.member_number}</span>
        </div>
      </div>

      {/* Member Profile Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card accentColor="#FACC15" className="lg:col-span-1">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-20 h-20 rounded-full border-3 border-slate-900 bg-brand-mint flex items-center justify-center text-3xl font-display font-black text-slate-900 shadow-[4px_4px_0px_0px_#0F172A] mb-4">
              {member.full_name.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-xl font-display font-black text-slate-900">{member.full_name}</h2>
            <p className="text-xs font-bold text-slate-500 mt-1">{member.member_number}</p>
          </div>

          <div className="space-y-3 border-t-2 border-dashed border-slate-200 pt-4">
            {[
              { icon: <User size={15} />, label: 'NIK', val: member.nik },
              { icon: <MapPin size={15} />, label: 'Alamat', val: member.address },
              { icon: <Phone size={15} />, label: 'No. HP', val: member.phone },
              { icon: <Mail size={15} />, label: 'Email', val: member.email || '-' },
              { icon: <Calendar size={15} />, label: 'Bergabung', val: formatDate(member.joined_date) },
              { icon: <Calendar size={15} />, label: 'Masa Keanggotaan', val: member.membership_period || '-' },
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

        {/* Savings Summary Cards */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-display font-black text-slate-900 border-b-2 border-slate-900 pb-2">
            Rekening Simpanan
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Simpanan Pokok', value: member.pokok_balance, color: '#FACC15', icon: <PiggyBank size={20} />, note: 'Dibayar sekali seumur hidup' },
              { label: 'Simpanan Wajib', value: member.wajib_balance, color: '#34D399', icon: <PiggyBank size={20} />, note: 'Iuran Rp 10.000/bulan' },
              { label: 'Simpanan Sukarela', value: member.sukarela_balance, color: '#BAE6FD', icon: <PiggyBank size={20} />, note: 'Tabungan bebas (min. Rp 20.000)' },
              { label: 'Total Simpanan', value: totalSavings, color: '#0F172A', icon: <PiggyBank size={20} />, note: 'Keseluruhan tabungan aktif', dark: true },
            ].map(({ label, value, color, icon, note, dark }) => (
              <div
                key={label}
                className={`memphis-card p-4 ${dark ? 'bg-slate-900 text-white' : 'bg-white'}`}
                style={!dark ? { borderTopColor: color, borderTopWidth: '4px' } : {}}
              >
                <div className="flex justify-between items-start mb-2">
                  <p className={`text-xs font-bold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</p>
                  <span className={`p-1.5 rounded border-2 ${dark ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-900 bg-white text-slate-900'}`}>
                    {icon}
                  </span>
                </div>
                <p className={`text-xl font-display font-black ${dark ? 'text-brand-mint' : 'text-slate-900'}`}>
                  {formatRupiah(value)}
                </p>
                <p className={`text-xs font-bold mt-1 ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{note}</p>
              </div>
            ))}
          </div>

          {/* Quick action buttons */}
          <div className="flex gap-3 pt-2">
            <Button variant="mint" onClick={() => navigate(`/savings?memberId=${id}`)}>
              <PiggyBank size={15} />
              Lihat Transaksi Simpanan
            </Button>
            <Button variant="white" onClick={() => navigate(`/loans?memberId=${id}`)}>
              <HandCoins size={15} />
              Riwayat Pinjaman
            </Button>
          </div>
        </div>
      </div>

      {/* Loan History */}
      <Card title="Riwayat Pinjaman">
        {loans.length === 0 ? (
          <p className="text-sm text-center font-bold text-slate-400 py-6">Belum ada riwayat pinjaman</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-display">
                  {['ID Pinjaman', 'Pokok', 'Tenor', 'Bunga/Bln', 'Angsuran/Bln', 'Status', 'Tgl. Pengajuan'].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-bold tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-100">
                {loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-sm">
                      <button
                        onClick={() => navigate(`/loans/${loan.id}`)}
                        className="font-display font-black text-slate-900 underline underline-offset-4 decoration-2 hover:text-brand-mint transition-colors"
                      >
                        #{loan.id}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm font-bold">{formatRupiah(loan.amount)}</td>
                    <td className="px-4 py-3 text-sm font-bold">{loan.tenor_months} Bln</td>
                    <td className="px-4 py-3 text-sm font-bold">{loan.interest_rate}%</td>
                    <td className="px-4 py-3 text-sm font-bold">{formatRupiah(loan.monthly_installment)}</td>
                    <td className="px-4 py-3">
                      <span className={`memphis-badge capitalize ${loanStatusColor[loan.status] || ''}`}>
                        {loanStatusLabel[loan.status] || loan.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-bold">{formatDate(loan.applied_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default MemberDetail;
