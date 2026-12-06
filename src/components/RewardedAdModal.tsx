import React, { useEffect, useState } from 'react';
import { soundFx } from '../utils/sound';

interface RewardedAdModalProps {
  open: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  onClose: () => void;
  onClaimReward: (coins: number) => void;
}

const REWARD_AMOUNT = 50;

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  open,
  soundEnabled,
  vibrationEnabled,
  onClose,
  onClaimReward,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (!open) {
      setSecondsLeft(5);
      setClaimed(false);
      return;
    }
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, secondsLeft]);

  if (!open) return null;

  const progressPct = Math.round(((5 - secondsLeft) / 5) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/80 flex items-center justify-center p-page-margin"
      role="dialog"
      aria-modal="true"
      aria-label="عرض المكافأة الاختياري"
    >
      <div className="w-full max-w-sm bg-surface rounded-2xl border border-outline-variant p-gutter-xl shadow-2xl flex flex-col items-center text-center gap-gutter-md">
        <div className="w-full flex items-center justify-between">
          <span className="font-label text-[11px] bg-secondary-container text-on-secondary-container px-gutter-sm py-0.5 rounded-full">
            مكافأة اختيارية • دون اتصال
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-secondary to-tertiary text-on-secondary flex items-center justify-center shadow-lg">
          <span className="material-symbols-outlined text-[42px] icon-filled">
            auto_stories
          </span>
        </div>

        <h2 className="font-headline text-headline-md text-on-surface">
          بطاقة التراث العربي اليومية
        </h2>
        <p className="font-body text-body-md text-on-surface-variant">
          هل تعلم أن اللغة العربية تضم أكثر من 12 مليون كلمة وجذرًا اشتقاقيًا تتيح تكوين آلاف المعاني الدقيقة؟
        </p>

        <div className="w-full flex flex-col gap-1">
          <div className="w-full h-2.5 bg-surface-container-low rounded-full overflow-hidden">
            <div
              className="h-full bg-secondary transition-all duration-700 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            {secondsLeft > 0
              ? `انتظر ${secondsLeft} ثوانٍ لفتح المكافأة...`
              : `المكافأة جاهزة: +${REWARD_AMOUNT} عملة ذهبية!`}
          </span>
        </div>

        <button
          type="button"
          disabled={secondsLeft > 0 || claimed}
          onClick={() => {
            setClaimed(true);
            soundFx.victory(soundEnabled, vibrationEnabled);
            onClaimReward(REWARD_AMOUNT);
            onClose();
          }}
          className="w-full bg-secondary text-on-secondary py-gutter-md rounded-xl border-b-4 border-on-secondary-container font-label text-label-lg disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed hover:brightness-105"
        >
          {secondsLeft > 0 ? `جاري التحضير (${secondsLeft})` : `استلام +${REWARD_AMOUNT} عملة`}
        </button>
      </div>
    </div>
  );
};
