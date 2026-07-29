import { AlertTriangle, Info, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TYPE_CONFIG = {
  danger: {
    icon: AlertTriangle,
    iconBg: 'bg-red-100 dark:bg-red-900/30',
    iconColor: 'text-red-600 dark:text-red-400',
    confirmClass: 'bg-red-600 hover:bg-red-700 text-white',
    titleClass: 'text-red-700 dark:text-red-400',
  },
  warning: {
    icon: AlertCircle,
    iconBg: 'bg-amber-100 dark:bg-amber-900/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
    confirmClass: 'bg-amber-600 hover:bg-amber-700 text-white',
    titleClass: 'text-amber-700 dark:text-amber-400',
  },
  info: {
    icon: Info,
    iconBg: 'bg-blue-100 dark:bg-blue-900/30',
    iconColor: 'text-blue-600 dark:text-blue-400',
    confirmClass: 'bg-primary-600 hover:bg-primary-700 text-white',
    titleClass: 'text-blue-700 dark:text-blue-400',
  },
};

export default function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  type = 'danger',
  onConfirm,
  onCancel,
  loading = false,
}) {
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.danger;
  const Icon = config.icon;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-black/50 dark:bg-black/60"
            onClick={onCancel}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="relative w-full max-w-sm bg-white dark:bg-surface-800 rounded-xl shadow-xl border border-gray-200 dark:border-surface-700 overflow-hidden"
          >
            <button
              onClick={onCancel}
              className="absolute top-3 right-3 p-1 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-surface-200 hover:bg-gray-100 dark:hover:bg-surface-700 transition-colors z-10"
            >
              <X size={16} />
            </button>

            <div className="p-6 pt-8">
              <div className="flex justify-center mb-4">
                <div className={`p-3 rounded-lg ${config.iconBg}`}>
                  <Icon size={24} className={config.iconColor} />
                </div>
              </div>

              <h3 className={`text-lg font-bold text-center mb-2 ${config.titleClass}`}>
                {title}
              </h3>

              <p className="text-sm text-gray-600 dark:text-surface-400 text-center leading-relaxed">
                {message}
              </p>
            </div>

            <div className="flex gap-3 px-6 pb-6 pt-2">
              <button
                onClick={onCancel}
                disabled={loading}
                className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 dark:border-surface-600 text-gray-700 dark:text-surface-300 font-medium text-sm hover:bg-gray-50 dark:hover:bg-surface-700 transition-colors disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                onClick={onConfirm}
                disabled={loading}
                className={`flex-1 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 ${config.confirmClass}`}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Procesando...
                  </span>
                ) : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
