import React, { useState } from 'react';
import { getPlayerRank } from '../hooks/usePlayerState';
import { AvatarFrameId, NavTab, PlayerState } from '../types/game';

interface AppShellProps {
  player: PlayerState;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

const AVATAR_SRC = '/src/assets/images/player_avatar_1796561370818.jpg';

const FRAME_BORDER_CLASSES: Record<AvatarFrameId, string> = {
  gold: 'border-secondary',
  emerald: 'border-success',
  violet: 'border-tertiary',
};

const NAV_ITEMS: { id: NavTab; label: string; icon: string }[] = [
  { id: 'map', label: 'الخريطة', icon: 'explore' },
  { id: 'modes', label: 'الأوضاع', icon: 'extension' },
  { id: 'shop', label: 'المتجر', icon: 'storefront' },
  { id: 'stats', label: 'الإحصائيات', icon: 'insights' },
];

export const PlayerAvatar: React.FC<{
  frame: AvatarFrameId;
  name: string;
  sizeClass?: string;
}> = ({ frame, name, sizeClass = 'w-10 h-10' }) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-primary text-on-primary border-2 ${FRAME_BORDER_CLASSES[frame]} shadow-sm shrink-0 flex items-center justify-center font-headline text-title-md`}
        aria-label={name}
      >
        {name.trim().charAt(0) || 'ع'}
      </div>
    );
  }

  return (
    <img
      src={AVATAR_SRC}
      alt={`صورة ${name}`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${sizeClass} rounded-full object-cover border-2 ${FRAME_BORDER_CLASSES[frame]} shadow-sm shrink-0`}
    />
  );
};

export const AppShell: React.FC<AppShellProps> = ({
  player,
  activeTab,
  onSelectTab,
  onOpenSettings,
  children,
}) => {
  const rankLabel = getPlayerRank(player.level);

  return (
    <div className="min-h-screen w-full bg-surface text-on-surface flex flex-col lg:flex-row">
      {/* Desktop Navigation Rail (lg+) */}
      <aside
        className="hidden lg:flex lg:w-68 lg:shrink-0 lg:flex-col lg:justify-between bg-surface-container border-l border-outline-variant p-gutter-xl sticky top-0 h-screen"
        aria-label="القائمة الجانبية"
      >
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-display text-headline-lg text-primary whitespace-nowrap">
              عبقري الكلمات
            </span>
          </div>

          <div className="flex items-center gap-gutter-md p-gutter-md rounded-xl bg-surface-container-low border border-outline-variant">
            <PlayerAvatar frame={player.activeFrame} name={player.playerName} sizeClass="w-12 h-12" />
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-md text-on-surface truncate">
                {player.playerName}
              </span>
              <span className="font-label text-label-sm text-on-primary-container bg-primary-container px-gutter-sm py-0.5 rounded-full w-fit mt-1">
                {rankLabel}
              </span>
            </div>
          </div>

          <nav className="flex flex-col gap-gutter-sm" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`flex items-center gap-gutter-md px-gutter-lg py-gutter-md rounded-lg font-label text-label-lg transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${isSelected ? 'icon-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-gutter-md pt-gutter-lg border-t border-outline-variant">
          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex items-center justify-center gap-gutter-xs bg-error-container text-on-error-container px-gutter-sm py-gutter-sm rounded-lg border border-outline-variant">
              <span className="material-symbols-outlined text-[18px] text-error icon-filled" aria-hidden="true">
                local_fire_department
              </span>
              <span className="font-label text-label-lg tabular-nums">{player.streak}</span>
            </div>
            <div className="flex items-center justify-center gap-gutter-xs bg-secondary-container text-on-secondary-container px-gutter-sm py-gutter-sm rounded-lg border border-secondary">
              <span className="material-symbols-outlined text-[18px] icon-filled" aria-hidden="true">
                monetization_on
              </span>
              <span className="font-label text-label-lg tabular-nums">
                {player.coins.toLocaleString('en-US')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full inline-flex items-center justify-center gap-gutter-sm py-gutter-sm px-gutter-md rounded-lg bg-surface-container-low text-on-surface border border-outline-variant hover:bg-primary-container transition-colors font-label text-label-lg whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              settings
            </span>
            <span>الإعدادات</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 max-w-md lg:max-w-4xl mx-auto w-full pb-24 lg:pb-10">
        {/* Top Status Bar (Mobile & Tablet Shell) */}
        <header className="lg:hidden sticky top-0 z-30 bg-surface-container border-b border-outline-variant px-page-margin py-gutter-md shadow-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <PlayerAvatar frame={player.activeFrame} name={player.playerName} />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-on-surface leading-tight truncate">
                  {player.playerName}
                </span>
                <span
                  role="status"
                  className="inline-flex items-center gap-gutter-xs bg-primary-container text-on-primary-container px-gutter-sm py-0.5 rounded-full w-fit"
                >
                  <span className="font-label text-label-sm whitespace-nowrap">{rankLabel}</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-gutter-xs shrink-0">
              {/* Streak Flame */}
              <div
                title="أيام التتابع"
                className="inline-flex items-center gap-gutter-xs bg-error-container text-on-error-container px-gutter-sm py-gutter-xs rounded-full border border-outline-variant"
              >
                <span
                  className="material-symbols-outlined text-[16px] text-error icon-filled"
                  aria-hidden="true"
                >
                  local_fire_department
                </span>
                <span className="font-label text-label-sm tabular-nums">{player.streak}</span>
              </div>

              {/* Coin Balance */}
              <button
                type="button"
                onClick={() => onSelectTab('shop')}
                title="رصيد العملات — افتح المتجر"
                className="inline-flex items-center gap-gutter-xs bg-secondary-container text-on-secondary-container border border-secondary px-gutter-sm py-gutter-xs rounded-full shadow-sm active:translate-y-0.5 transition-transform"
              >
                <span
                  className="material-symbols-outlined text-[16px] text-on-secondary-container icon-filled"
                  aria-hidden="true"
                >
                  monetization_on
                </span>
                <span className="font-label text-label-sm tabular-nums">
                  {player.coins.toLocaleString('en-US')}
                </span>
              </button>

              {/* Settings Button */}
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="الإعدادات"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container-low text-on-surface border border-outline-variant hover:bg-primary-container active:translate-y-0.5 transition-transform"
              >
                <span className="material-symbols-outlined text-[20px]">settings</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-page-margin lg:px-8 pt-gutter-lg lg:pt-8 flex flex-col gap-gutter-xl">
          {children}
        </main>
      </div>

      {/* Bottom Navigation Bar (Mobile Shell) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 max-w-md mx-auto bg-surface-container border-t border-outline-variant px-gutter-sm py-gutter-sm shadow-lg"
        aria-label="التنقل الرئيسي"
      >
        <div role="tablist" className="grid grid-cols-4 gap-gutter-xs">
          {NAV_ITEMS.map((item) => {
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-gutter-xs py-gutter-sm rounded-lg transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${isSelected ? 'icon-filled' : ''}`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="font-label text-label-sm">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
