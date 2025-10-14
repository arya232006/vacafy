import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

type Toast = { id: number; message: string; type?: 'info'|'success'|'error' };
type ToastContextType = { show: (message: string, type?: Toast['type']) => void };

const ToastContext = createContext<ToastContextType|undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(1);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter(t => t.id !== id));
  }, []);

  const show = useCallback((message: string, type: Toast['type']='info') => {
    const id = idRef.current++;
    setToasts((prev) => [...prev, { id, message, type }]);
    // Auto dismiss after 3.2s
    setTimeout(() => remove(id), 3200);
  }, [remove]);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-[1000] space-y-2">
        {toasts.map((t) => (
          <div key={t.id}
               className={`animate-fade-up px-3 py-2 rounded shadow border text-sm ${
                  t.type==='success' ? 'bg-green-50 border-green-200 text-green-800' :
                  t.type==='error' ? 'bg-red-50 border-red-200 text-red-800' :
                  'bg-gray-50 border-gray-200 text-gray-800'
               }`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
