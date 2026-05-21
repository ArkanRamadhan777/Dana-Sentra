import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Calendar, Menu } from 'lucide-react';
import { formatDate } from '../../utils/format';
import BrandLogo from './BrandLogo';

export const Navbar = ({ onMenuClick = () => {} }) => {
  const { user } = useAuth();

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <header className="bg-white border-b-3 border-slate-900 py-3 sm:py-4 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0 shadow-[0px_2px_0px_0px_rgba(15,23,42,0.05)]">
      {/* Page Title Context */}
      <div className="flex items-center gap-2 text-slate-800 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden w-10 h-10 rounded-lg border-2 border-slate-900 bg-brand-yellow flex items-center justify-center shadow-[2px_2px_0px_0px_#0F172A] shrink-0"
          aria-label="Buka menu"
        >
          <Menu size={19} />
        </button>
        <BrandLogo className="hidden sm:inline-flex w-8 h-8 rounded-md border-2 border-slate-900 bg-white p-1 shrink-0" />
        <h2 className="font-display font-bold text-sm sm:text-base lg:text-lg tracking-tight truncate">
          Sistem Simpan Pinjam Koperasi Dana Sentra
        </h2>
      </div>

      {/* Right Stats / Info */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Real-time date display */}
        <div className="hidden md:flex items-center gap-2 bg-slate-50 border-2 border-slate-900 px-3.5 py-1.5 rounded-lg shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-display font-bold text-xs text-slate-800">
          <Calendar size={14} className="text-slate-900" />
          <span>{formatDate(todayStr)}</span>
        </div>

        {/* Co-op ID Card (Anggota Badge) */}
        {user && user.role === 'anggota' && user.memberNumber && (
          <div className="bg-brand-mint text-slate-950 border-2 border-slate-900 px-2.5 sm:px-3.5 py-1.5 rounded-lg shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-display font-black text-[10px] sm:text-xs uppercase tracking-wider">
            ID: {user.memberNumber}
          </div>
        )}
      </div>
    </header>
  );
};
export default Navbar;
