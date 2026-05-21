import React from 'react';

export const Button = ({ 
  children, 
  onClick, 
  type = 'button', 
  variant = 'yellow', // 'yellow', 'mint', 'navy', 'white'
  loading = false, 
  disabled = false, 
  className = '' 
}) => {
  const baseClasses = 'px-5 py-2.5 text-sm font-bold font-display rounded-lg transition-all duration-150 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] border-3 border-slate-900 flex items-center justify-center gap-2 cursor-pointer';
  
  const variantClasses = {
    yellow: 'bg-brand-yellow text-slate-900 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_rgba(15,23,42,1)] active:translate-x-px active:translate-y-px active:shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]',
    mint: 'bg-brand-mint text-slate-900 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_rgba(15,23,42,1)] active:translate-x-px active:translate-y-px active:shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]',
    navy: 'bg-slate-900 text-white shadow-[3px_3px_0px_0px_#34D399] hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_#34D399] active:translate-x-px active:translate-y-px active:shadow-[1px_1px_0px_0px_#34D399]',
    white: 'bg-white text-slate-900 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_rgba(15,23,42,1)] active:translate-x-px active:translate-y-px active:shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]'
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseClasses} ${variantClasses[variant]} ${disabled || loading ? 'opacity-50 cursor-not-allowed transform-none shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]' : ''} ${className}`}
    >
      {loading && (
        <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {children}
    </button>
  );
};
export default Button;
