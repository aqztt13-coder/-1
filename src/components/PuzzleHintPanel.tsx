import React, { useState } from 'react';
import { PlayerState } from '../types/game';

export type HintActionType = 'letter' | 'word' | 'remove-extra' | 'extra-clue';

export interface HintOptionConfig {
  type: HintActionType;
  label: string;
  description: string;
  cost: number;
  freeBoosterKey?: 'hints' | 'reveals';
  icon: string;
  disabled?: boolean;
  onExecute: () => void;
}

interface PuzzleHintPanelProps {
  open: boolean;
  player: PlayerState;
  options: HintOptionConfig[];
  onClose: () => void;
  onOpenRewardedAd?: () => void;
}

export const PuzzleHintPanel: React.FC<PuzzleHintPanelProps> = ({
  open,
  player,
  options,
  onClose,
  onOpenRewardedAd,
}) => {
  const [pendingOption, setPendingOption] = useState<HintOptionConfig | null>(null);

  if (!open) return null;

  const getEffectiveCostText = (opt: HintOptionConfig) => {
    if (opt.freeBoosterKey && player.boosters[opt.freeBoosterKey] > 0) {
      return {
        isFree: true,
        text: `مجاني (${player.boosters[opt.freeBoosterKey]} متاح)`,
        canAfford: true,
      };
    }
    return {
      isFree: false,
      text: `${opt.cost} عملة`,
      canAfford: player.coins >= opt.cost,
    };
  };

  const handleClose = () => {
    setPendingOption(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/70 flex items-end sm:items-center justify-center p-page-margin"
      role="dialog"
      aria-modal="true"
      aria-label="مركز التلميحات الذكية"
    >
      <div className="w-full max-w-md bg-surface rounded-2xl border border-outline-variant p-gutter-lg shadow-2xl flex flex-col gap-gutter-md animate-word-pop">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px] icon-filled">lightbulb</span>
            </span>
            <div>
              <h2 className="font-headline text-title-md text-on-surface">تلميحات اللغز</h2>
              <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                رصيدك الحالي: {player.coins.toLocaleString('en-US')} عملة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق التلميحات"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {pendingOption ? (
          <div className="bg-secondary-container/50 border-2 border-secondary rounded-xl p-gutter-md flex flex-col gap-gutter-md">
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-[24px] text-secondary icon-filled">
                help
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-md text-on-surface">
                  تأكيد استخدام: {pendingOption.label}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {(() => {
                    const info = getEffectiveCostText(pendingOption);
                    return info.isFree
                      ? `سيتم استخدام معزز مجاني واحد (${info.text}) دون خصم عملات.`
                      : `سيتم خصم ${pendingOption.cost} عملة ذهبية من رصيدك.`;
                  })()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  const opt = pendingOption;
                  setPendingOption(null);
                  onClose();
                  opt.onExecute();
                }}
                className="flex-1 bg-secondary text-on-secondary py-gutter-sm rounded-lg border-b-4 border-on-secondary-container font-label text-label-lg cursor-pointer hover:brightness-105"
              >
                تأكيد واستخدام
              </button>
              <button
                type="button"
                onClick={() => setPendingOption(null)}
                className="flex-1 bg-surface-container text-on-surface py-gutter-sm rounded-lg border border-outline-variant font-label text-label-lg cursor-pointer"
              >
                رجوع
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {options.map((opt) => {
              const info = getEffectiveCostText(opt);
              const isDisabled = opt.disabled || !info.canAfford;

              return (
                <button
                  key={opt.type}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => {
                    if (!info.canAfford) {
                      if (onOpenRewardedAd) {
                        setPendingOption(null);
                      }
                      return;
                    }
                    setPendingOption(opt);
                  }}
                  className={`w-full text-right rounded-xl border p-gutter-md flex items-center justify-between gap-gutter-sm transition-colors ${
                    opt.disabled
                      ? 'bg-surface-container-low border-outline-variant opacity-50 cursor-not-allowed'
                      : isDisabled
                        ? 'bg-surface-container-low border-outline-variant opacity-75 cursor-pointer'
                        : 'bg-surface-container border-outline-variant hover:border-secondary cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[20px] icon-filled">
                        {opt.icon}
                      </span>
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface">{opt.label}</span>
                      <span className="font-body text-[12px] text-on-surface-variant truncate">
                        {opt.description}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-gutter-sm py-1 rounded-full font-label text-[11px] shrink-0 tabular-nums ${
                      info.isFree
                        ? 'bg-success-container text-on-success-container'
                        : info.canAfford
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    {opt.disabled ? 'غير متاح' : info.text}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {onOpenRewardedAd && !pendingOption && (
          <button
            type="button"
            onClick={() => {
              handleClose();
              onOpenRewardedAd();
            }}
            className="w-full inline-flex items-center justify-center gap-gutter-xs bg-tertiary-container text-on-tertiary-container border border-tertiary/40 py-gutter-sm rounded-xl font-label text-label-sm cursor-pointer hover:brightness-95"
          >
            <span className="material-symbols-outlined text-[18px] icon-filled">play_circle</span>
            <span>تحتاج عملات؟ شاهد عرضًا قصيرًا (+50 عملة)</span>
          </button>
        )}
      </div>
    </div>
  );
};
