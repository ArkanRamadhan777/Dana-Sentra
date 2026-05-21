import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from './Button';

export const ErrorState = ({ 
  message = 'Gagal memuat data dari server. Silakan coba beberapa saat lagi.', 
  onRetry 
}) => {
  return (
    <div className="border-3 border-rose-600 bg-rose-50 rounded-xl p-8 max-w-xl mx-auto my-6 shadow-[5px_5px_0px_0px_#E11D48] text-center flex flex-col items-center justify-center">
      <div className="w-14 h-14 bg-rose-600 rounded-full border-3 border-slate-900 flex items-center justify-center mb-4 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)]">
        <ShieldAlert size={28} className="text-white" />
      </div>
      <h3 className="text-xl font-bold font-display text-rose-950 mb-2">Terjadi Kesalahan</h3>
      <p className="text-rose-800 mb-6 font-medium max-w-sm">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="navy">
          Coba Lagi
        </Button>
      )}
    </div>
  );
};
export default ErrorState;
