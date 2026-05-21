import React from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { HelpCircle } from 'lucide-react';

export const ConfirmDialog = ({ 
  isOpen, 
  title = 'Konfirmasi Tindakan', 
  message = 'Apakah Anda yakin ingin melakukan tindakan ini?', 
  confirmText = 'Ya, Lanjutkan', 
  cancelText = 'Batal', 
  onConfirm, 
  onCancel, 
  loading = false,
  variant = 'yellow' // 'yellow', 'mint', 'navy'
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md animate-in fade-in zoom-in duration-200">
        <Card title={title} className="relative z-10 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex gap-4 items-start mb-6">
            <div className="w-12 h-12 rounded-full border-3 border-slate-900 bg-slate-100 flex items-center justify-center shrink-0">
              <HelpCircle size={24} className="text-slate-900" />
            </div>
            <p className="text-slate-700 font-medium leading-relaxed pt-1">
              {message}
            </p>
          </div>
          
          <div className="flex gap-3 justify-end border-t border-dashed border-slate-200 pt-4">
            <Button onClick={onCancel} variant="white" disabled={loading}>
              {cancelText}
            </Button>
            <Button onClick={onConfirm} variant={variant} loading={loading}>
              {confirmText}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
export default ConfirmDialog;
