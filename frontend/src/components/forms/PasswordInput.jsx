import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export const PasswordInput = React.forwardRef(({
  label,
  error,
  className = '',
  ...props
}, ref) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label className="font-display font-bold text-slate-800 text-sm pl-1">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          ref={ref}
          className={`memphis-input w-full pr-12 ${error ? 'border-rose-500 focus:border-rose-500 focus:shadow-[3px_3px_0px_0px_#EF4444]' : ''}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md border-2 border-slate-900 bg-white text-slate-900 flex items-center justify-center shadow-[1px_1px_0px_0px_#0F172A] hover:bg-slate-50 transition-colors"
          aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
          title={visible ? 'Sembunyikan password' : 'Tampilkan password'}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      {error && (
        <span className="text-xs font-bold text-rose-600 pl-1">
          {error.message || error}
        </span>
      )}
    </div>
  );
});

PasswordInput.displayName = 'PasswordInput';
export default PasswordInput;
