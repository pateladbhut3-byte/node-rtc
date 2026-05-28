import React from 'react';

export default function Button({ children, variant = 'primary', className = '', ...props }) {
  const btnClass = variant === 'primary' ? 'glass-button-primary' : 'glass-button-secondary';
  return (
    <button
      className={`px-5 py-3 rounded-2xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${btnClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
