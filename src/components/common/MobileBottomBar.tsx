import React from 'react';
import { Home, Wrench, Workflow as WorkflowIcon, Sparkles, User as UserIcon } from 'lucide-react';

interface MobileBottomBarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({ currentView, onNavigate }) => {
  const items = [
    { label: 'Home', view: 'home', icon: Home },
    { label: 'Tools', view: 'tools', icon: Wrench },
    { label: 'Workflows', view: 'workflows', icon: WorkflowIcon },
    { label: 'Vault AI', view: 'ai', icon: Sparkles },
    { label: 'Dashboard', view: 'dashboard', icon: UserIcon },
  ];

  return (
    <div
      id="mobile-bottom-bar"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/80 px-2 py-1.5 flex items-center justify-around shadow-lg pb-[env(safe-area-inset-bottom)]"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.view;
        return (
          <button
            key={item.view}
            onClick={() => onNavigate(item.view)}
            className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-2 rounded-xl transition-colors ${
              isActive
                ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Icon className={`w-5 h-5 ${isActive ? 'scale-110' : ''} transition-transform`} />
            <span className="text-[10px] mt-0.5">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
