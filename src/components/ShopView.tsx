import React from 'react';
import { AvatarFrameId, PlayerState } from '../types/game';
import { soundFx } from '../utils/sound';

interface ShopViewProps {
  player: PlayerState;
  onBuyItem: (item: {
    cost: number;
    boosterType?: 'hints' | 'reveals' | 'streakFreezes';
    boosterQty?: number;
    frameId?: AvatarFrameId;
  }) => boolean;
  onEquipFrame: (frameId: AvatarFrameId) => void;
  onNotify: (message: string) => void;
  onOpenRewardedAd?: () => void;
}

const BOOSTER_PACKS: {
  id: string;
  title: string;
  description: string;
  cost: number;
  icon: string;
  iconBg: string;
  boosterType: 'hints' | 'reveals' | 'streakFreezes';
  qty: number;
}[] = [
  {
    id: 'pack-hints',
    title: 'حزمة 3 تلميحات',
    description: 'اكشف 3 أحرف في الشبكة أو الألغاز مجانًا.',
    cost: 35,
    icon: 'lightbulb',
    iconBg: 'bg-secondary-container text-on-secondary-container',
    boosterType: 'hints',
    qty: 3,
  },
  {
    id: 'pack-reveals',
    title: 'حزمة كشف كلمتين',
    description: 'اكشف كلمتين كاملتين عند الحاجة.',
    cost: 65,
    icon: 'magic_button',
    iconBg: 'bg-tertiary-container text-on-tertiary-container',
    boosterType: 'reveals',
    qty: 2,
  },
  {
    id: 'pack-freeze',
    title: 'درع حماية السلسلة',
    description: 'يحافظ على سلسلة أيامك المتواصلة دون انقطاع.',
    cost: 80,
    icon: 'shield',
    iconBg: 'bg-primary-container text-on-primary-container',
    boosterType: 'streakFreezes',
    qty: 1,
  },
];

const AVATAR_FRAMES: {
  id: AvatarFrameId;
  title: string;
  description: string;
  cost: number;
  ringClass: string;
}[] = [
  {
    id: 'gold',
    title: 'الإطار الذهبي الأصيل',
    description: 'الإطار الكلاسيكي للعباقرة.',
    cost: 0,
    ringClass: 'border-secondary bg-secondary-container',
  },
  {
    id: 'emerald',
    title: 'إطار الزمرد الملكي',
    description: 'تألق بلون واحات النخيل الخضراء.',
    cost: 120,
    ringClass: 'border-success bg-success-container',
  },
  {
    id: 'violet',
    title: 'إطار البنفسج الإبداعي',
    description: 'رمز التفوق في التحدي اليومي.',
    cost: 180,
    ringClass: 'border-tertiary bg-tertiary-container',
  },
];

export const ShopView: React.FC<ShopViewProps> = ({
  player,
  onBuyItem,
  onEquipFrame,
  onNotify,
  onOpenRewardedAd,
}) => {
  const handlePurchaseBooster = (pack: (typeof BOOSTER_PACKS)[number]) => {
    const ok = onBuyItem({
      cost: pack.cost,
      boosterType: pack.boosterType,
      boosterQty: pack.qty,
    });
    if (ok) {
      soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
      onNotify(`تم شراء «${pack.title}» وإضافتها إلى مخزونك!`);
    } else {
      soundFx.errorShake(player.soundEnabled, player.vibrationEnabled);
      onNotify('رصيد العملات لا يكفي لهذه الحزمة.');
    }
  };

  const handleFrameAction = (frame: (typeof AVATAR_FRAMES)[number]) => {
    const isUnlocked = player.unlockedFrames.includes(frame.id);
    if (isUnlocked) {
      onEquipFrame(frame.id);
      soundFx.tileSelect(player.soundEnabled, 3, player.vibrationEnabled);
      onNotify(`تم تفعيل «${frame.title}».`);
      return;
    }
    const ok = onBuyItem({ cost: frame.cost, frameId: frame.id });
    if (ok) {
      soundFx.victory(player.soundEnabled, player.vibrationEnabled);
      onNotify(`مبارك! تم فتح وتفعيل «${frame.title}».`);
    } else {
      soundFx.errorShake(player.soundEnabled, player.vibrationEnabled);
      onNotify('رصيد العملات لا يكفي لفتح هذا الإطار.');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">متجر العباقرة</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            استبدل عملاتك الذهبية بمعززات مساعدة وإطارات شخصية مميزة.
          </p>
        </div>
      </div>

      {/* Inventory Strip */}
      <section
        aria-label="مخزونك الحالي"
        className="grid grid-cols-3 gap-gutter-sm bg-surface-container rounded-xl border border-outline-variant p-gutter-md shadow-sm"
      >
        <div className="flex flex-col items-center gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface-variant">التلميحات</span>
          <span className="font-headline text-headline-md text-on-surface tabular-nums">
            {player.boosters.hints}
          </span>
        </div>
        <div className="flex flex-col items-center gap-gutter-xs border-x border-outline-variant">
          <span className="font-label text-label-sm text-on-surface-variant">كشف كلمة</span>
          <span className="font-headline text-headline-md text-on-surface tabular-nums">
            {player.boosters.reveals}
          </span>
        </div>
        <div className="flex flex-col items-center gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface-variant">درع السلسلة</span>
          <span className="font-headline text-headline-md text-on-surface tabular-nums">
            {player.boosters.streakFreezes}
          </span>
        </div>
      </section>

      {onOpenRewardedAd && (
        <section aria-label="عملات مجانية اختيارية">
          <article className="bg-gradient-to-l from-tertiary to-primary text-on-primary rounded-xl p-gutter-lg shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-xl bg-secondary text-on-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px] icon-filled">
                  play_circle
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-title-md text-on-primary">
                  عملات مجانية اختيارية (+50 عملة)
                </h2>
                <p className="font-body text-body-md text-primary-container">
                  شاهد بطاقة معرفية قصيرة لمدة 5 ثوانٍ واحصل على 50 عملة ذهبية فورًا.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenRewardedAd}
              className="inline-flex items-center justify-center gap-gutter-xs bg-secondary text-on-secondary px-gutter-lg py-gutter-sm rounded-xl border-b-4 border-on-secondary-container font-label text-label-lg shrink-0 cursor-pointer hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[18px] icon-filled">
                monetization_on
              </span>
              <span>+50 عملة</span>
            </button>
          </article>
        </section>
      )}

      {/* Booster Packs */}
      <section aria-label="حزم المعززات" className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-on-surface">حزم المعززات</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {BOOSTER_PACKS.map((pack) => (
            <article
              key={pack.id}
              className="bg-surface-container rounded-lg border border-outline-variant border-b-4 p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex items-start gap-gutter-md">
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${pack.iconBg}`}
                >
                  <span className="material-symbols-outlined text-[24px] icon-filled">
                    {pack.icon}
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-title text-title-md text-on-surface">{pack.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {pack.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handlePurchaseBooster(pack)}
                className="w-full inline-flex items-center justify-center gap-gutter-xs bg-secondary text-on-secondary py-gutter-sm rounded-lg border-b-4 border-on-secondary-container font-label text-label-lg active:translate-y-0.5 cursor-pointer hover:brightness-105"
              >
                <span className="material-symbols-outlined text-[18px] icon-filled" aria-hidden="true">
                  monetization_on
                </span>
                <span className="tabular-nums">شراء ({pack.cost})</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Avatar Frames */}
      <section aria-label="إطارات الصورة الشخصية" className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-on-surface">إطارات الحساب</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {AVATAR_FRAMES.map((frame) => {
            const isUnlocked = player.unlockedFrames.includes(frame.id);
            const isActive = player.activeFrame === frame.id;

            return (
              <article
                key={frame.id}
                className={`bg-surface-container rounded-lg border p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md ${
                  isActive ? 'border-secondary border-2' : 'border-outline-variant'
                }`}
              >
                <div className="flex items-center gap-gutter-md">
                  <div className={`w-12 h-12 rounded-full border-4 shrink-0 ${frame.ringClass}`} />
                  <div className="flex flex-col">
                    <h3 className="font-title text-title-md text-on-surface">{frame.title}</h3>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {frame.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isActive}
                  onClick={() => handleFrameAction(frame)}
                  className={`w-full py-gutter-sm rounded-lg font-label text-label-lg transition-colors ${
                    isActive
                      ? 'bg-success-container text-on-success-container cursor-default'
                      : isUnlocked
                        ? 'bg-primary text-on-primary cursor-pointer hover:brightness-110'
                        : 'bg-secondary text-on-secondary border-b-4 border-on-secondary-container cursor-pointer hover:brightness-105'
                  }`}
                >
                  {isActive
                    ? 'مُفعّل حاليًا'
                    : isUnlocked
                      ? 'تفعيل الإطار'
                      : `فتح (${frame.cost} عملة)`}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
