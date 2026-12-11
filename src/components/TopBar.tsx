import React from 'react';

export type ActiveTab = 'workspace' | 'preview' | 'saved' | 'rates';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'preview', label: 'Preview' },
  { id: 'saved', label: 'Saved' },
  { id: 'rates', label: 'Rates' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeTab, onTabChange }) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-2.5 sm:px-4 min-h-10 py-1 flex items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => onTabChange('workspace')}
          className="text-[11px] sm:text-sm font-bold tracking-tight leading-tight text-left text-slate-900 font-display sm:whitespace-nowrap cursor-pointer"
        >
          Chandan Sharma Carpentry Billing
        </button>

        <nav className="flex items-center gap-2.5 sm:gap-5 shrink-0 overflow-x-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
