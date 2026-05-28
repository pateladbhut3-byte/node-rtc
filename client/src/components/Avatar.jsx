import React from 'react';

const GRADIENTS = [
  'from-emerald-400 to-teal-500',
  'from-rose-400 to-pink-500',
  'from-indigo-400 to-violet-500',
  'from-amber-400 to-orange-500',
  'from-sky-400 to-blue-500',
  'from-purple-400 to-fuchsia-500'
];

export default function Avatar({ src, name, size = 'md', status, ...props }) {
  // Determine avatar dimensions
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-24 h-24 text-2xl',
  };

  const getInitials = (n) => {
    if (!n) return '?';
    const parts = n.trim().split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n[0].toUpperCase();
  };

  const getGradientClass = (n) => {
    if (!n) return GRADIENTS[0];
    const code = n.charCodeAt(0) || 0;
    return GRADIENTS[code % GRADIENTS.length];
  };

  return (
    <div className="relative inline-block select-none" {...props}>
      {src ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          className={`${sizes[size] || sizes.md} rounded-full object-cover border border-slate-100 dark:border-dark-border/40`}
        />
      ) : (
        <div
          className={`${sizes[size] || sizes.md} rounded-full flex items-center justify-center font-bold text-white bg-gradient-to-br ${getGradientClass(
            name
          )} border border-slate-200/20 dark:border-white/10`}
        >
          {getInitials(name)}
        </div>
      )}
      
      {status && (
        <span
          className={`absolute bottom-0 right-0 block rounded-full ring-2 ring-white dark:ring-dark-bg ${
            status === 'online' ? 'bg-brand-green' : 'bg-slate-400'
          } ${size === 'sm' ? 'w-2 h-2' : size === 'lg' ? 'w-4 h-4' : 'w-3 h-3'}`}
        />
      )}
    </div>
  );
}
