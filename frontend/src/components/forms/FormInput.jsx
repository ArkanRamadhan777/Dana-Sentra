import React from 'react';

export const FormInput = React.forwardRef(({ 
  label, 
  error, 
  type = 'text', 
  className = '', 
  ...props 
}, ref) => {
  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label className="font-display font-bold text-slate-800 text-sm pl-1">
          {label}
        </label>
      )}
      <input
        type={type}
        ref={ref}
        className={`memphis-input w-full ${error ? 'border-rose-500 focus:border-rose-500 focus:shadow-[3px_3px_0px_0px_#EF4444]' : ''}`}
        {...props}
      />
      {error && (
        <span className="text-xs font-bold text-rose-600 pl-1">
          {error.message || error}
        </span>
      )}
    </div>
  );
});

FormInput.displayName = 'FormInput';
export default FormInput;
