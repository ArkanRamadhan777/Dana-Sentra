import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { 
  LayoutDashboard, 
  Users, 
  PiggyBank, 
  HandCoins, 
  CalendarClock, 
  Coins, 
  FilePieChart, 
  Settings,
  LogOut,
  X
} from 'lucide-react';
import BrandLogo from './BrandLogo';

export const Sidebar = ({ isOpen = false, onClose = () => {} }) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const menuItems = [
    {
      path: '/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={20} />,
      roles: ['admin', 'pengurus', 'bendahara', 'anggota']
    },
    {
      path: '/members',
      label: 'Data Anggota',
      icon: <Users size={20} />,
      roles: ['admin', 'pengurus', 'bendahara']
    },
    {
      path: '/savings',
      label: 'Simpanan',
      icon: <PiggyBank size={20} />,
      roles: ['admin', 'pengurus', 'bendahara', 'anggota']
    },
    {
      path: '/loans',
      label: 'Pinjaman',
      icon: <HandCoins size={20} />,
      roles: ['admin', 'pengurus', 'bendahara', 'anggota']
    },
    {
      path: '/installments',
      label: 'Angsuran',
      icon: <CalendarClock size={20} />,
      roles: ['admin', 'pengurus', 'bendahara', 'anggota']
    },
    {
      path: '/shu',
      label: 'Sisa Hasil Usaha',
      icon: <Coins size={20} />,
      roles: ['admin', 'pengurus', 'bendahara', 'anggota']
    },
    {
      path: '/reports',
      label: 'Laporan Koperasi',
      icon: <FilePieChart size={20} />,
      roles: ['admin', 'pengurus', 'bendahara']
    },
    {
      path: '/settings',
      label: 'Pengaturan',
      icon: <Settings size={20} />,
      roles: ['admin']
    }
  ];

  const allowedMenu = menuItems.filter(item => item.roles.includes(user.role));

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-slate-950/40 transition-opacity lg:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-[min(18rem,86vw)] lg:w-64 bg-white border-r-3 border-slate-900 flex flex-col shrink-0 min-h-dvh memphis-dots-bg transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
      {/* Brand Header */}
      <div className="p-6 border-b-3 border-slate-900 bg-brand-yellow flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandLogo className="w-9 h-9 rounded-md bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#FFFFFF] p-1" />
          <span className="font-display font-black text-xl text-slate-900 tracking-tight">
            Dana Sentra
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden w-9 h-9 rounded-lg border-2 border-slate-900 bg-white flex items-center justify-center shadow-[2px_2px_0px_0px_#0F172A]"
          aria-label="Tutup menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-4 space-y-2.5 overflow-y-auto no-visible-scrollbar">
        {allowedMenu.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `
              flex items-center gap-3 px-4 py-3 rounded-lg font-display font-bold text-sm border-2 border-transparent transition-all duration-150
              ${isActive 
                ? 'bg-slate-900 text-white border-slate-900 shadow-[3px_3px_0px_0px_rgba(52,211,153,1)]' 
                : 'text-slate-700 hover:bg-slate-100 hover:border-slate-900 hover:text-slate-900 hover:shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]'}
            `}
          >
            <span className="shrink-0">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Session Footer */}
      <div className="p-4 border-t-3 border-slate-900 bg-slate-50">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-white border-2 border-slate-900 mb-3 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
          <div className="w-10 h-10 rounded-full border-2 border-slate-900 bg-brand-mint flex items-center justify-center shrink-0 font-display font-black text-slate-950">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm text-slate-900 truncate leading-tight">{user.name}</p>
            <p className="text-xs font-bold font-display uppercase tracking-wider text-slate-500 mt-0.5">
              {user.role}
            </p>
          </div>
        </div>
        
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 py-2 border-2 border-slate-900 text-slate-700 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-900 rounded-lg font-display font-bold text-xs cursor-pointer transition-all duration-150 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:shadow-[3px_3px_0px_0px_rgba(225,29,72,1)]"
        >
          <LogOut size={14} />
          <span>Keluar Aplikasi</span>
        </button>
      </div>
      </aside>
    </>
  );
};
export default Sidebar;
