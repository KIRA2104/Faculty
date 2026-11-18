import { useEffect } from 'react';

interface SimpleNoticeModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  onClose: () => void;
}

export function SimpleNoticeModal({
  isOpen,
  title = 'Notice',
  message,
  onClose,
}: SimpleNoticeModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[350] flex items-center justify-center p-4 bg-black/40"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="simple-notice-title"
    >
      <div
        className="w-full max-w-md bg-white rounded-md shadow-lg border border-gray-200 p-6 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          id="simple-notice-title"
          className="text-base font-semibold text-gray-900 tracking-normal mb-2"
        >
          {title}
        </h3>
        <p className="text-sm text-gray-700 leading-relaxed font-normal">
          {message}
        </p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 rounded-md transition-colors"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

