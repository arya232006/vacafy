import React, { useEffect } from 'react';

export default function Modal({ open, onClose, title, children, footer }:{
  open: boolean;
  onClose: ()=>void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1100]">
      <div className="absolute inset-0 bg-black/40 animate-fade" onClick={onClose} />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white rounded-lg border shadow-lg animate-scale overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <h3 className="text-lg font-semibold">{title || 'Details'}</h3>
            <button className="text-gray-500 hover:text-gray-700" onClick={onClose}>✕</button>
          </div>
          <div className="p-4 max-h-[70vh] overflow-auto">{children}</div>
          {footer && (
            <div className="px-4 py-3 border-t bg-gray-50">{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
}
