import React, { useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, Info } from 'lucide-react';

export const Toast = ({ 
  message, 
  type = 'success', // 'success', 'error', 'info'
  onClose, 
  duration = 4000 
}) => {
  useEffect(() => {
    if (!message) return;
    
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const bgClasses = {
    success: 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-[4px_4px_0px_0px_#10B981]',
    error: 'bg-rose-50 border-rose-500 text-rose-950 shadow-[4px_4px_0px_0px_#F43F5E]',
    info: 'bg-amber-50 border-amber-500 text-amber-950 shadow-[4px_4px_0px_0px_#F59E0B]'
  };

  const icons = {
    success: <CheckCircle className="text-emerald-600" size={20} />,
    error: <AlertTriangle className="text-rose-600" size={20} />,
    info: <Info className="text-amber-600" size={20} />
  };

  return (
    <div className="fixed bottom-5 right-5 z-[999] max-w-sm animate-in slide-in-from-bottom-5 duration-200">
      <div className={`flex items-start gap-3 p-4 border-3 border-slate-900 rounded-xl font-medium ${bgClasses[type]}`}>
        <div className="shrink-0 pt-0.5">{icons[type]}</div>
        <div className="flex-1 text-sm leading-relaxed">{message}</div>
        <button 
          onClick={onClose} 
          className="shrink-0 p-0.5 hover:bg-slate-200/50 rounded-full text-slate-500 hover:text-slate-900 transition-colors"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
export default Toast;
