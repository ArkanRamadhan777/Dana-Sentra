import React from 'react';

export const CurrencyInput = React.forwardRef(({ 
  label, 
  error, 
  onChange, 
  value, 
  className = '', 
  ...props 
}, ref) => {
  
  // Format numeric input to human-readable string (e.g. 50000 -> "50.000")
  const formatDisplay = (val) => {
    if (val === undefined || val === null || val === '') return '';
    const numericStr = String(val).replace(/\D/g, '');
    if (!numericStr) return '';
    return new Intl.NumberFormat('id-ID').format(parseInt(numericStr));
  };

  const handleInputChange = (e) => {
    const rawVal = e.target.value;
    const sanitizedVal = rawVal.replace(/\D/g, '');
    const numericVal = sanitizedVal ? parseInt(sanitizedVal) : '';
    
    // Call the original onChange from react-hook-form
    if (onChange) {
      onChange(numericVal);
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label className="font-display font-bold text-slate-800 text-sm pl-1">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <span className="absolute left-3.5 font-display font-bold text-slate-900 border-r-2 border-slate-300 pr-2 select-none">
          Rp
        </span>
        <input
          type="text"
          ref={ref}
          value={formatDisplay(value)}
          onChange={handleInputChange}
          className={`memphis-input w-full pl-12 font-bold ${error ? 'border-rose-500 focus:border-rose-500 focus:shadow-[3px_3px_0px_0px_#EF4444]' : ''}`}
          placeholder="0"
          {...props}
        />
      </div>
      {error && (
        <span className="text-xs font-bold text-rose-600 pl-1">
          {error.message || error}
        </span>
      )}
    </div>
  );
});

CurrencyInput.displayName = 'CurrencyInput';
export default CurrencyInput;
