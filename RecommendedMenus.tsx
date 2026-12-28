import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { api } from '../api';
import { MenuItem } from '../types';
import { DynamicIcon } from './DynamicIcon';

interface Props {
  currentRoute: string;
  onNavigate: (route: string) => void;
  hidden: boolean;
}

export const RecommendedMenus: React.FC<Props> = ({ currentRoute, onNavigate, hidden }) => {
  const [items, setItems] = useState<MenuItem[]>([]);
  const lastRoute = useRef(currentRoute);

  // Record each page change, then refresh the suggestions
  useEffect(() => {
    let cancelled = false;
    const changed = lastRoute.current !== currentRoute;
    lastRoute.current = currentRoute;
    (async () => {
      try {
        if (changed) await api.menus.recordClick(currentRoute);
        const res = await api.menus.getRecommendations();
        if (!cancelled) setItems(res.recommendations);
      } catch {
        // Suggestions are optional: never block navigation
      }
    })();
    return () => { cancelled = true; };
  }, [currentRoute]);

  if (hidden || items.length === 0) return null;

  return (
    <div className="pb-3 mb-2 border-b border-slate-100 space-y-1">
      <div className="px-3 pb-1 flex items-center gap-1.5 text-[10px] font-semibold text-blue-600 uppercase tracking-wider">
        <Sparkles className="w-3 h-3" /> Suggested for you
      </div>
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onNavigate(item.route)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-blue-50 transition-colors"
        >
          <DynamicIcon name={item.icon} className="w-4 h-4 shrink-0 text-blue-600" />
          <span className="truncate">{item.title}</span>
        </button>
      ))}
    </div>
  );
};
