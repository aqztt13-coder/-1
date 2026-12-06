import React, { useState } from 'react';
import { PlayerState } from '../types/game';
import { sanitizePlayerName } from '../utils/playerStateSecurity';

interface SettingsModalProps {
  player: PlayerState;
  onUpdateSettings: (
    patch: Partial<
      Pick<
        PlayerState,
        | 'playerName'
        | 'soundEnabled'
        | 'musicEnabled'
        | 'vibrationEnabled'
        | 'animationsEnabled'
        | 'darkMode'
      >
    >
  ) => void;
  onResetProgress: () => void;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  player,
  onUpdateSettings,
  onResetProgress,
  onClose,
  onNotify,
}) => {
  const [nameInput, setNameInput] = useState(player.playerName);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizePlayerName(nameInput, '');
    if (!cleaned) {
      onNotify('يرجى إدخال اسم صالح مكوّن من حروف مقروءة.');
      return;
    }
    setNameInput(cleaned);
    onUpdateSettings({ playerName: cleaned });
    onNotify('تم تحديث اسم اللاعب.');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/70 flex items-center justify-center p-page-margin"
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات اللعبة"
    >
      <div className="w-full max-w-md bg-surface rounded-xl border border-outline-variant p-gutter-xl shadow-2xl flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-surface">الإعدادات</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Player Name */}
        <form onSubmit={handleSaveName} className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="player-name-input"
            className="font-label text-label-sm text-on-surface-variant"
          >
            اسم اللاعب
          </label>
          <div className="flex items-center gap-gutter-sm">
            <input
              id="player-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={28}
              className="flex-1 rounded-lg border border-outline-variant bg-surface-container px-gutter-md py-gutter-sm font-title text-title-md text-on-surface focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-lg font-label text-label-lg cursor-pointer"
            >
              حفظ
            </button>
          </div>
        </form>

        {/* Toggles */}
        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => onUpdateSettings({ darkMode: !player.darkMode })}
            className="w-full flex items-center justify-between bg-surface-container border border-outline-variant rounded-lg p-gutter-md cursor-pointer"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[22px] text-secondary icon-filled">
                {player.darkMode ? 'dark_mode' : 'light_mode'}
              </span>
              <span className="font-title text-title-md text-on-surface">المظهر الليلي</span>
            </div>
            <span
              className={`font-label text-label-sm px-gutter-md py-0.5 rounded-full ${
                player.darkMode
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {player.darkMode ? 'داكن' : 'فاتح'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !player.soundEnabled })}
            className="w-full flex items-center justify-between bg-surface-container border border-outline-variant rounded-lg p-gutter-md cursor-pointer"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[22px] text-primary">
                {player.soundEnabled ? 'volume_up' : 'volume_off'}
              </span>
              <span className="font-title text-title-md text-on-surface">المؤثرات الصوتية</span>
            </div>
            <span
              className={`font-label text-label-sm px-gutter-md py-0.5 rounded-full ${
                player.soundEnabled
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {player.soundEnabled ? 'مفعلة' : 'متوقفة'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ musicEnabled: !player.musicEnabled })}
            className="w-full flex items-center justify-between bg-surface-container border border-outline-variant rounded-lg p-gutter-md cursor-pointer"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[22px] text-secondary icon-filled">
                {player.musicEnabled ? 'music_note' : 'music_off'}
              </span>
              <span className="font-title text-title-md text-on-surface">الموسيقى الخلفية</span>
            </div>
            <span
              className={`font-label text-label-sm px-gutter-md py-0.5 rounded-full ${
                player.musicEnabled
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {player.musicEnabled ? 'مفعلة' : 'متوقفة'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ vibrationEnabled: !player.vibrationEnabled })}
            className="w-full flex items-center justify-between bg-surface-container border border-outline-variant rounded-lg p-gutter-md cursor-pointer"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[22px] text-primary">
                vibration
              </span>
              <span className="font-title text-title-md text-on-surface">الاهتزاز اللمسي</span>
            </div>
            <span
              className={`font-label text-label-sm px-gutter-md py-0.5 rounded-full ${
                player.vibrationEnabled
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {player.vibrationEnabled ? 'مفعل' : 'متوقف'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ animationsEnabled: !player.animationsEnabled })}
            className="w-full flex items-center justify-between bg-surface-container border border-outline-variant rounded-lg p-gutter-md cursor-pointer"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[22px] text-tertiary">animation</span>
              <span className="font-title text-title-md text-on-surface">الحركات والتأثيرات</span>
            </div>
            <span
              className={`font-label text-label-sm px-gutter-md py-0.5 rounded-full ${
                player.animationsEnabled
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {player.animationsEnabled ? 'مفعلة' : 'مبسطة'}
            </span>
          </button>
        </div>

        {/* Reset Progress */}
        <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-sm">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-gutter-sm rounded-lg border border-error/40 text-error font-label text-label-lg hover:bg-error-container transition-colors cursor-pointer"
            >
              إعادة ضبط التقدم
            </button>
          ) : (
            <div className="bg-error-container border border-error/40 rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
              <p className="font-body text-body-md text-on-error-container">
                هل أنت متأكد من إعادة ضبط العملات والمراحل إلى نقطة البداية؟
              </p>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    onClose();
                    onNotify('تمت إعادة ضبط التقدم.');
                  }}
                  className="flex-1 bg-error text-on-error py-gutter-xs rounded-lg font-label text-label-lg cursor-pointer"
                >
                  تأكيد الضبط
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 bg-surface-container text-on-surface py-gutter-xs rounded-lg border border-outline-variant font-label text-label-lg cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
