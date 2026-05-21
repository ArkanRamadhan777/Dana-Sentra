import React from 'react';

export const Footer = () => {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="border-t-3 border-slate-900 bg-white py-4 px-8 text-center font-display font-bold text-xs text-slate-500 flex items-center justify-between shadow-[0px_-2px_0px_0px_rgba(15,23,42,0.05)]">
      <span>
        &copy; {currentYear} Dana Sentra. Hak Cipta Dilindungi Undang-Undang.
      </span>
      <span className="flex items-center gap-1 text-slate-800">
        Dibuat untuk Koperasi Kampung &bull; Standar Production-Ready
      </span>
    </footer>
  );
};
export default Footer;
