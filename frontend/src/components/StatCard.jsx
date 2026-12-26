import React from 'react';

const VALUE_TONES = {
  default: 'text-slate-900',
  success: 'text-emerald-600',
  warning: 'text-amber-600',
  danger: 'text-red-600',
  brand: 'text-brand-600',
};

export default function StatCard({ label, value, icon: Icon, tone = 'default' }) {
  return (
    <div className="enterprise-card p-5 space-y-2">
      <div className="flex items-center justify-between text-slate-500">
        <span className="text-xs font-medium">{label}</span>
        {Icon && <Icon className="w-4 h-4 text-slate-400" />}
      </div>
      <div className={`text-2xl font-bold ${VALUE_TONES[tone] || VALUE_TONES.default}`}>
        {value}
      </div>
    </div>
  );
}
