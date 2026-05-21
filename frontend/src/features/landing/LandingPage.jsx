import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BarChart3,
  HandCoins,
  LockKeyhole,
  PiggyBank,
  ShieldCheck,
  Users
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import BrandLogo from '../../components/layout/BrandLogo';

const highlights = [
  {
    label: 'Simpanan',
    value: 'Pokok, wajib, sukarela',
    icon: PiggyBank,
    color: 'bg-brand-mint'
  },
  {
    label: 'Pinjaman',
    value: 'Akad dan angsuran jelas',
    icon: HandCoins,
    color: 'bg-brand-yellow'
  },
  {
    label: 'Laporan',
    value: 'Kas koperasi transparan',
    icon: BarChart3,
    color: 'bg-sky-100'
  }
];

const features = [
  {
    title: 'Portal anggota',
    copy: 'Anggota bisa melihat status simpanan, pinjaman, angsuran, dan SHU dari satu dashboard.',
    icon: Users
  },
  {
    title: 'Manajemen kas',
    copy: 'Pengurus dapat mencatat transaksi, meninjau kolektibilitas, dan menjaga data tetap rapi.',
    icon: Banknote
  },
  {
    title: 'Akses berbasis peran',
    copy: 'Admin, pengurus, bendahara, dan anggota mendapat menu sesuai tanggung jawabnya.',
    icon: LockKeyhole
  }
];

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-950 memphis-grid-bg no-visible-scrollbar">
      <section className="min-h-screen flex flex-col">
        <header className="shrink-0 px-4 sm:px-6 lg:px-8 py-4">
          <nav className="mx-auto max-w-7xl flex items-center justify-between gap-4">
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <BrandLogo className="w-11 h-11 rounded-lg bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_#FACC15] p-1" />
              <span className="font-display font-black text-xl sm:text-2xl tracking-tight truncate">
                Dana Sentra
              </span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                className="memphis-btn-white inline-flex items-center justify-center px-3 sm:px-4 py-2 text-xs sm:text-sm"
              >
                {isAuthenticated ? 'Dashboard' : 'Masuk'}
              </Link>
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="memphis-btn-navy inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm"
              >
                <span>{isAuthenticated ? 'Buka App' : 'Daftar'}</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </nav>
        </header>

        <div className="flex-1 px-4 sm:px-6 lg:px-8 pb-6">
          <div className="mx-auto max-w-7xl h-full grid lg:grid-cols-[1.04fr_0.96fr] gap-6 lg:gap-8 items-center">
            <div className="py-6 sm:py-8 lg:py-0">
              <div className="inline-flex items-center gap-2 border-2 border-slate-900 rounded bg-white px-3 py-1.5 shadow-[2px_2px_0px_0px_#0F172A] font-display font-black text-xs uppercase tracking-wide">
                <ShieldCheck size={15} />
                Sistem koperasi simpan pinjam
              </div>

              <h1 className="mt-5 max-w-3xl font-display font-black text-4xl sm:text-5xl lg:text-6xl leading-[1.02] tracking-normal">
                Kelola dana anggota lebih rapi, cepat, dan transparan.
              </h1>

              <p className="mt-5 max-w-2xl text-sm sm:text-base lg:text-lg font-bold leading-7 text-slate-700">
                Dana Sentra membantu koperasi mencatat simpanan, pinjaman, angsuran, laporan, dan pembagian SHU dalam satu ruang kerja yang mudah dipakai pengurus maupun anggota.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  className="memphis-btn-yellow inline-flex items-center justify-center gap-2 px-5 py-3 text-sm"
                >
                  <span>Mulai Sekarang</span>
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/login"
                  className="memphis-btn-white inline-flex items-center justify-center px-5 py-3 text-sm"
                >
                  Masuk Anggota
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {highlights.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="memphis-card bg-white p-4">
                      <div className={`w-10 h-10 ${item.color} border-2 border-slate-900 rounded-lg flex items-center justify-center shadow-[2px_2px_0px_0px_#0F172A]`}>
                        <Icon size={20} />
                      </div>
                      <p className="mt-3 font-display font-black text-base">{item.label}</p>
                      <p className="mt-1 text-xs font-bold text-slate-600 leading-5">{item.value}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pb-6 lg:pb-0">
              <div className="memphis-card bg-white p-4 sm:p-5 lg:p-6">
                <div className="rounded-lg border-3 border-slate-900 overflow-hidden bg-slate-950 text-white shadow-[4px_4px_0px_0px_#34D399]">
                  <div className="bg-brand-yellow text-slate-950 border-b-3 border-slate-900 p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-display font-black text-lg">Ringkasan Koperasi</p>
                      <p className="text-xs font-bold text-slate-700">Mei 2026</p>
                    </div>
                    <BadgeCheck size={24} />
                  </div>

                  <div className="p-4 sm:p-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg border-2 border-white/80 bg-white text-slate-950 p-3">
                        <p className="text-xs font-bold text-slate-500 uppercase">Simpanan</p>
                        <p className="font-display font-black text-lg sm:text-xl mt-1">Rp128 Jt</p>
                      </div>
                      <div className="rounded-lg border-2 border-white/80 bg-brand-mint text-slate-950 p-3">
                        <p className="text-xs font-bold text-slate-700 uppercase">Anggota</p>
                        <p className="font-display font-black text-lg sm:text-xl mt-1">342</p>
                      </div>
                    </div>

                    <div className="rounded-lg border-2 border-white/80 bg-slate-900 p-4">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>Kolektibilitas</span>
                        <span>82%</span>
                      </div>
                      <div className="mt-3 h-5 rounded-full border-2 border-white bg-slate-700 p-0.5">
                        <div className="h-full w-[82%] rounded-full bg-brand-yellow border-r-2 border-white" />
                      </div>
                    </div>

                    <div className="space-y-3">
                      {['Setoran wajib anggota', 'Angsuran pinjaman', 'Estimasi SHU berjalan'].map((text, index) => (
                        <div key={text} className="flex items-center justify-between rounded-lg border-2 border-white/80 bg-white text-slate-950 p-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 shrink-0 rounded border-2 border-slate-900 bg-brand-yellow flex items-center justify-center font-display font-black">
                              {index + 1}
                            </span>
                            <span className="font-bold text-sm truncate">{text}</span>
                          </div>
                          <ArrowRight size={16} className="shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 pb-8">
        <div className="mx-auto max-w-7xl grid md:grid-cols-3 gap-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="memphis-card bg-white p-5">
                <Icon size={26} className="text-slate-900" />
                <h2 className="mt-4 font-display font-black text-lg">{feature.title}</h2>
                <p className="mt-2 text-sm font-bold leading-6 text-slate-600">{feature.copy}</p>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};

export default LandingPage;
