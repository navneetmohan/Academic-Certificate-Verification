import React from 'react';

export default function LoadingState({ rows = 5, message }) {
  if (message) {
    return (
      <div className="enterprise-card py-16 text-center space-y-3">
        <div className="w-7 h-7 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-medium text-slate-600">{message}</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 bg-slate-100 rounded-lg" />
      ))}
    </div>
  );
}
