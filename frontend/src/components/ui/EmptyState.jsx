import React from 'react';
import { AlertCircle } from 'lucide-react';

export const EmptyState = ({ 
  title = 'Data Tidak Ditemukan', 
  description = 'Maaf, data yang Anda cari tidak ada atau belum diinput.', 
  actionButton 
}) => {
  return (
    <div className="memphis-card p-12 text-center flex flex-col items-center justify-center max-w-lg mx-auto my-6 memphis-dots-bg">
      <div className="w-16 h-16 bg-brand-yellow rounded-full border-3 border-slate-900 flex items-center justify-center mb-4 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)]">
        <AlertCircle size={32} className="text-slate-900" />
      </div>
      <h3 className="text-2xl font-bold font-display text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-600 mb-6 max-w-sm">{description}</p>
      {actionButton && <div className="mt-2">{actionButton}</div>}
    </div>
  );
};
export default EmptyState;
