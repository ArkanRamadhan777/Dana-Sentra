import React from 'react';

export const SelectInput = React.forwardRef(({ 
  label, 
  options = [], // [{ value: 'x', label: 'X' }]
  error, 
  className = '', 
  placeholder = 'Pilih opsi...', 
  ...props 
}, ref) => {
  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label className="font-display font-bold text-slate-800 text-sm pl-1">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          className={`memphis-input w-full appearance-none pr-10 bg-no-repeat ${error ? 'border-rose-500 focus:border-rose-500 focus:shadow-[3px_3px_0px_0px_#EF4444]' : ''}`}
          style={{
            backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%230F172A' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
            backgroundPosition: 'right 12px center',
            backgroundSize: '16px'
          }}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <span className="text-xs font-bold text-rose-600 pl-1">
          {error.message || error}
        </span>
      )}
    </div>
  );
});

SelectInput.displayName = 'SelectInput';
export default SelectInput;
