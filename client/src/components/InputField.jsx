import React from 'react';

export default function InputField({ label, id, error, className = '', ...props }) {
  return (
    <div className={`flex flex-col gap-2 w-full ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-slate-600 dark:text-dark-muted px-1">
          {label}
        </label>
      )}
      <input
        id={id}
        className="glass-input px-4 py-3 rounded-2xl text-slate-800 dark:text-dark-text text-sm focus:ring-2 focus:ring-brand-green/20"
        {...props}
      />
      {error && <span className="text-xs text-rose-500 font-medium px-1 mt-0.5">{error}</span>}
    </div>
  );
}
