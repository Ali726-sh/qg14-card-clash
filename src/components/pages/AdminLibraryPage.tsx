import React, { useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { t } from '../../shared/i18n';
import type {
  CardDef,
  ElementId,
  Language,
  LibrarySnapshot,
  RarityId,
} from '../../shared/types';
import { AnimeCard } from '../ui/AnimeCard';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

interface CardFormState {
  id?: string;
  nameEn: string;
  nameAr: string;
  animeTitle: string;
  rarity: RarityId;
  attack: number;
  defense: number;
  element: ElementId;
  traitName: string;
  abilityName: string;
  abilityDescription: string;
  artworkUrl: string | null;
  imageDataUrl: string | null;
  enabled: boolean;
}

export function AdminLibraryPage({
  lang,
  token,
  library,
  onRefresh,
  onInspectCard,
  onBack,
}: {
  lang: Language;
  token: string;
  library: LibrarySnapshot;
  onRefresh: () => Promise<void>;
  onInspectCard: (card: CardDef) => void;
  onBack: () => void;
}) {
  const [subTab, setSubTab] = useState<'cards' | 'settings'>('cards');
  const [editing, setEditing] = useState<CardFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [defaultHp, setDefaultHp] = useState(library.settings.defaultHp);
  const [maxRounds, setMaxRounds] = useState(library.settings.maxRounds);
  const [cardsPerPlayer, setCardsPerPlayer] = useState(library.settings.cardsPerPlayer);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAr = lang === 'ar';

  const openNewCard = () => {
    setError(null);
    setEditing({
      nameEn: '',
      nameAr: '',
      animeTitle: '',
      rarity: 'rare',
      attack: 1800,
      defense: 1500,
      element: 'flame',
      traitName: '',
      abilityName: '',
      abilityDescription: '',
      artworkUrl: null,
      imageDataUrl: null,
      enabled: true,
    });
  };

  const openEditCard = (card: CardDef) => {
    setError(null);
    const anime = library.anime.find((a) => a.id === card.animeId);
    const trait = library.traits.find((tr) => tr.id === card.traitId);
    const ability = library.abilities.find((ab) => ab.id === card.abilityId);
    setEditing({
      id: card.id,
      nameEn: card.nameEn,
      nameAr: card.nameAr,
      animeTitle: anime ? (isAr ? anime.titleAr : anime.titleEn) : '',
      rarity: card.rarity,
      attack: card.attack,
      defense: card.defense,
      element: card.element,
      traitName: trait ? (isAr ? trait.nameAr : trait.nameEn) : '',
      abilityName: ability ? (isAr ? ability.nameAr : ability.nameEn) : '',
      abilityDescription: ability
        ? (isAr ? ability.descriptionAr : ability.descriptionEn) ?? ''
        : '',
      artworkUrl: card.artworkUrl ?? null,
      imageDataUrl: null,
      enabled: card.enabled,
    });
  };

  const handleAbilityInputChange = (value: string) => {
    setEditing((prev) => {
      if (!prev) return prev;
      const trimmed = value.trim().toLowerCase();
      const matched = library.abilities.find(
        (ab) =>
          ab.nameEn.toLowerCase() === trimmed || ab.nameAr.toLowerCase() === trimmed
      );
      return {
        ...prev,
        abilityName: value,
        abilityDescription:
          matched && !prev.abilityDescription.trim()
            ? (isAr ? matched.descriptionAr : matched.descriptionEn)
            : prev.abilityDescription,
      };
    });
  };

  const readImageFile = (file: File, onLoaded: (dataUrl: string) => void) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError(
        isAr
          ? 'يُسمح فقط بصور PNG أو JPEG أو WebP.'
          : 'Only PNG, JPEG, or WebP images are allowed.'
      );
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(
        isAr
          ? 'يجب أن يكون حجم الصورة أقل من 3 ميجابايت.'
          : 'Image must be smaller than 3 MB.'
      );
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.onerror = () => {
      setError(isAr ? 'تعذر قراءة ملف الصورة.' : 'Failed to read image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFormImageSelect = (file: File) => {
    readImageFile(file, (dataUrl) => {
      setEditing((prev) => (prev ? { ...prev, imageDataUrl: dataUrl } : prev));
    });
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setError(null);

    const animeTitle = editing.animeTitle.trim();
    const abilityName = editing.abilityName.trim();
    if (!animeTitle) {
      setError(isAr ? 'يرجى كتابة اسم الأنمي.' : 'Please enter an anime title.');
      return;
    }
    if (!abilityName) {
      setError(isAr ? 'يرجى كتابة اسم الخاصية / القدرة.' : 'Please enter an ability name.');
      return;
    }

    setSaving(true);
    try {
      await api.saveCard(token, {
        id: editing.id,
        nameEn: editing.nameEn.trim(),
        nameAr: editing.nameAr.trim(),
        animeTitle,
        rarity: editing.rarity,
        attack: Number(editing.attack) || 0,
        defense: Number(editing.defense) || 0,
        element: editing.element,
        traitName: editing.traitName.trim() || undefined,
        abilityName,
        abilityDescription: editing.abilityDescription.trim() || undefined,
        artworkUrl: editing.artworkUrl,
        imageDataUrl: editing.imageDataUrl,
        enabled: editing.enabled,
      });
      await onRefresh();
      setEditing(null);
      setNotice(isAr ? 'تم حفظ البطاقة.' : 'Card saved.');
      window.setTimeout(() => setNotice(null), 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? 'فشل حفظ البطاقة.' : 'Failed to save card.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (cardId: string, file: File) => {
    readImageFile(file, async (dataUrl) => {
      try {
        await api.uploadCardArtwork(token, cardId, dataUrl);
        await onRefresh();
        setNotice(isAr ? 'تم رفع الصورة.' : 'Artwork uploaded.');
        window.setTimeout(() => setNotice(null), 2200);
      } catch (err) {
        setError(err instanceof Error ? err.message : isAr ? 'فشل رفع الصورة.' : 'Upload failed.');
      }
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.saveSettings(token, { defaultHp, maxRounds, cardsPerPlayer });
      await onRefresh();
      setNotice(isAr ? 'تم حفظ الإعدادات.' : 'Settings saved.');
      window.setTimeout(() => setNotice(null), 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? 'فشل حفظ الإعدادات.' : 'Failed to save settings.');
    }
  };

  const previewUrl = editing ? editing.imageDataUrl || editing.artworkUrl : null;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4a64a]/20 pb-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs text-[#cbb8be] hover:text-[#f3d27d] mb-1.5"
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
            <span>{t(lang, 'backToDashboard')}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#faf5f0]">
            {t(lang, 'adminTitle')}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('cards')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
              subTab === 'cards' ? 'bg-[#3d1021] border-[#f0cb72] text-[#fde68a]' : 'bg-[#1a060d] border-[#d4a64a]/25 text-[#cbb8be]'
            }`}
          >
            {t(lang, 'cardsTab')} ({library.cards.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('settings')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
              subTab === 'settings' ? 'bg-[#3d1021] border-[#f0cb72] text-[#fde68a]' : 'bg-[#1a060d] border-[#d4a64a]/25 text-[#cbb8be]'
            }`}
          >
            {t(lang, 'settingsTab')}
          </button>
          {subTab === 'cards' && (
            <button
              type="button"
              onClick={openNewCard}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold qg-gold-button"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t(lang, 'addCard')}</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-[#0c4a38]/50 border border-[#34d399]/50 px-4 py-2.5 text-xs text-[#d1fae5]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-[#be123c]/20 border border-[#fb7185]/50 px-4 py-2.5 text-xs text-[#fecdd3]">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSaveCard}
          className="qg-surface-elevated rounded-2xl p-6 flex flex-col lg:flex-row gap-6"
        >
          {/* Inline 3:4 Image Preview & Uploader */}
          <div className="flex flex-row lg:flex-col items-center lg:items-stretch gap-4 lg:w-44 shrink-0">
            <div className="w-28 lg:w-full aspect-[3/4] rounded-xl overflow-hidden border border-[#d4a64a]/35 bg-[#14040a] flex flex-col items-center justify-center relative shrink-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={editing.nameAr || editing.nameEn || (isAr ? 'معاينة البطاقة' : 'Card preview')}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 p-3 text-center text-[#9d858d]">
                  <ImageIcon className="w-7 h-7 opacity-60" />
                  <span className="text-[11px] leading-snug">
                    {isAr ? 'صورة البطاقة (3:4)' : 'Card Art (3:4)'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 flex-1 lg:flex-none">
              <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#2a0a16] hover:bg-[#3d1021] border border-[#d4a64a]/40 text-[#f0cb72] cursor-pointer transition-colors text-center">
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {previewUrl
                    ? isAr
                      ? 'تغيير الصورة'
                      : 'Change Image'
                    : isAr
                      ? 'رفع صورة'
                      : 'Upload Image'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFormImageSelect(file);
                    e.target.value = '';
                  }}
                />
              </label>

              {previewUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setEditing((prev) =>
                      prev ? { ...prev, artworkUrl: null, imageDataUrl: null } : prev
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#14040a] hover:bg-[#be123c]/25 border border-[#fb7185]/35 text-[#fecdd3] transition-colors"
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  <span>{isAr ? 'إزالة الصورة' : 'Remove Image'}</span>
                </button>
              )}

              <p className="text-[10px] leading-relaxed text-[#9d858d] text-start lg:text-center">
                {isAr
                  ? 'PNG أو JPG أو WebP حتى 3 ميجابايت.'
                  : 'PNG, JPG, or WebP up to 3 MB.'}
              </p>
            </div>
          </div>

          {/* Card Fields */}
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 content-start">
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {isAr ? 'الاسم (عربي)' : 'Name (AR)'}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={editing.nameAr}
                onChange={(e) => setEditing({ ...editing, nameAr: e.target.value })}
                placeholder={isAr ? 'مثال: سيف اللهب' : 'e.g. سيف اللهب'}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0] placeholder:text-[#7c656d]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {isAr ? 'الاسم (إنجليزي)' : 'Name (EN)'}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={editing.nameEn}
                onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                placeholder="e.g. Flame Blade"
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0] placeholder:text-[#7c656d]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {t(lang, 'anime')}
              </label>
              <input
                type="text"
                required
                list="qg14-anime-options"
                maxLength={100}
                value={editing.animeTitle}
                onChange={(e) => setEditing({ ...editing, animeTitle: e.target.value })}
                placeholder={isAr ? 'اكتب اسم الأنمي أو اختر من القائمة' : 'Type or choose an anime'}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0] placeholder:text-[#7c656d]"
              />
              <datalist id="qg14-anime-options">
                {library.anime.map((a) => (
                  <option key={a.id} value={isAr ? a.titleAr : a.titleEn} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {t(lang, 'rarity')}
              </label>
              <select
                value={editing.rarity}
                onChange={(e) => setEditing({ ...editing, rarity: e.target.value as RarityId })}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0]"
              >
                {library.rarities.map((r) => (
                  <option key={r.id} value={r.id}>{isAr ? r.labelAr : r.labelEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {t(lang, 'element')}
              </label>
              <select
                value={editing.element}
                onChange={(e) => setEditing({ ...editing, element: e.target.value as ElementId })}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0]"
              >
                {library.elements.map((el) => (
                  <option key={el.id} value={el.id}>{isAr ? el.labelAr : el.labelEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {t(lang, 'trait')}
              </label>
              <input
                type="text"
                list="qg14-trait-options"
                maxLength={80}
                value={editing.traitName}
                onChange={(e) => setEditing({ ...editing, traitName: e.target.value })}
                placeholder={isAr ? 'اكتب السمة (اختياري)' : 'Type a trait (optional)'}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0] placeholder:text-[#7c656d]"
              />
              <datalist id="qg14-trait-options">
                {library.traits.map((tr) => (
                  <option key={tr.id} value={isAr ? tr.nameAr : tr.nameEn} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {t(lang, 'attack')}
              </label>
              <input
                type="number"
                min={0}
                max={99999}
                value={editing.attack}
                onChange={(e) => setEditing({ ...editing, attack: Number(e.target.value) })}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm font-mono text-[#faf5f0]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {t(lang, 'defense')}
              </label>
              <input
                type="number"
                min={0}
                max={99999}
                value={editing.defense}
                onChange={(e) => setEditing({ ...editing, defense: Number(e.target.value) })}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm font-mono text-[#faf5f0]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {isAr ? 'الخاصية / القدرة' : 'Ability / Special'}
              </label>
              <input
                type="text"
                required
                list="qg14-ability-options"
                maxLength={100}
                value={editing.abilityName}
                onChange={(e) => handleAbilityInputChange(e.target.value)}
                placeholder={isAr ? 'اكتب اسم الخاصية أو اختر من القائمة' : 'Type or choose an ability'}
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0] placeholder:text-[#7c656d]"
              />
              <datalist id="qg14-ability-options">
                {library.abilities.map((ab) => (
                  <option key={ab.id} value={isAr ? ab.nameAr : ab.nameEn} />
                ))}
              </datalist>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
                {isAr ? 'وصف الخاصية (اختياري)' : 'Ability Description (optional)'}
              </label>
              <input
                type="text"
                maxLength={300}
                value={editing.abilityDescription}
                onChange={(e) => setEditing({ ...editing, abilityDescription: e.target.value })}
                placeholder={
                  isAr
                    ? 'اكتب تأثير الخاصية عند تفعيلها...'
                    : 'Describe what this ability does when activated...'
                }
                className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm text-[#faf5f0] placeholder:text-[#7c656d]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/30 text-[#faf5f0]"
              >
                {t(lang, 'cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg text-xs font-bold qg-gold-button disabled:opacity-60"
              >
                {saving ? (isAr ? 'جارٍ الحفظ...' : 'Saving...') : t(lang, 'saveCard')}
              </button>
            </div>
          </div>
        </form>
      )}

      {subTab === 'cards' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {library.cards.map((card) => (
            <div key={card.id} className="flex flex-col gap-1.5">
              <AnimeCard card={card} lang={lang} compact onInspect={onInspectCard} />
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => openEditCard(card)}
                  className="text-[11px] font-semibold text-[#f0cb72] hover:underline"
                >
                  {t(lang, 'editCard')}
                </button>
                <label className="inline-flex items-center gap-1 text-[11px] text-[#67e8f9] cursor-pointer hover:underline">
                  <Upload className="w-3 h-3" />
                  <span>{t(lang, 'uploadArtwork')}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(card.id, file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="qg-surface rounded-2xl p-6 max-w-xl flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
              {t(lang, 'defaultHpLabel')}
            </label>
            <input
              type="number"
              min={1}
              max={99}
              value={defaultHp}
              onChange={(e) => setDefaultHp(Number(e.target.value))}
              className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2.5 text-sm font-mono text-[#faf5f0]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
              {t(lang, 'maxRoundsLabel')}
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={maxRounds}
              onChange={(e) => setMaxRounds(Number(e.target.value))}
              className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2.5 text-sm font-mono text-[#faf5f0]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#f0cb72] mb-1">
              {t(lang, 'cardsPerPlayerLabel')}
            </label>
            <input
              type="number"
              min={5}
              max={30}
              value={cardsPerPlayer}
              onChange={(e) => setCardsPerPlayer(Number(e.target.value))}
              className="w-full rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2.5 text-sm font-mono text-[#faf5f0]"
            />
          </div>
          <button type="submit" className="self-start px-5 py-2.5 rounded-xl text-xs font-bold qg-gold-button">
            {t(lang, 'saveSettings')}
          </button>
        </form>
      )}
    </div>
  );
}
