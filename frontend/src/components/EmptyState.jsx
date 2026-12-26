import React from 'react';
import { FileText } from 'lucide-react';

export default function EmptyState({ icon: Icon = FileText, title, description, action }) {
  return (
    <div className="py-14 px-4 text-center space-y-2.5">
      <Icon className="w-8 h-8 text-slate-300 mx-auto" />
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {description && <p className="text-xs text-slate-500 max-w-sm mx-auto">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
