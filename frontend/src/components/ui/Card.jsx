import React from 'react';

export const Card = ({ children, className = '', title, accentColor = '', interactive = false }) => {
  return (
    <div className={`memphis-card p-6 ${interactive ? 'memphis-card-interactive cursor-pointer' : ''} ${className}`}>
      {accentColor && (
        <div 
          className="h-3 w-full -mt-6 -mx-6 mb-4 rounded-t-lg border-b-3 border-slate-900" 
          style={{ backgroundColor: accentColor }}
        />
      )}
      {title && (
        <h3 className="text-xl font-bold font-display text-slate-900 mb-4 border-b-2 border-dashed border-slate-300 pb-2">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
};
export default Card;
