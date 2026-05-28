import React from 'react';

export default function GlassCard({ children, className = '', heavy = false, ...props }) {
  const baseClass = heavy ? 'glass-panel-heavy' : 'glass-panel';
  return (
    <div
      className={`${baseClass} rounded-3xl overflow-hidden transition-all duration-300 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
