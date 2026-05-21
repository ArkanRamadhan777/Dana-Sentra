import React from 'react';

export const LoadingState = ({ message = 'Memuat data...' }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 w-full text-center">
      <div className="relative w-16 h-16 mb-4">
        {/* Memphis style retro loaders */}
        <div className="absolute top-0 left-0 w-full h-full border-4 border-slate-900 rounded-full border-t-brand-yellow border-r-brand-mint animate-spin"></div>
        <div className="absolute top-2 left-2 w-12 h-12 border-4 border-slate-900 rounded-full border-b-brand-yellow border-l-brand-mint animate-spin-reverse opacity-75"></div>
      </div>
      <p className="font-display font-bold text-slate-800 text-lg animate-pulse">{message}</p>
    </div>
  );
};
export default LoadingState;
