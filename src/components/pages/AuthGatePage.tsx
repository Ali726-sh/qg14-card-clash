import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { t } from '../../shared/i18n';
import type { AuthSession, Language } from '../../shared/types';
import { QG14Emblem } from '../ui/Logo';

export function AuthGatePage({
  lang,
  mode,
  authConfigured,
  onSuccess,
  onBack,
}: {
  lang: Language;
  mode: 'judge' | 'token';
  authConfigured: boolean;
  onSuccess: (session: AuthSession) => void;
  onBack: () => void;
}) {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isSetup = mode === 'judge' && !authConfigured;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'token') {
        const res = await api.loginToken(accessToken.trim());
        onSuccess(res.session);
      } else if (isSetup) {
        if (passcode !== confirmPasscode) {
          setError(lang === 'ar' ? 'رمزا الدخول غير متطابقين.' : 'Passcodes do not match.');
          setLoading(false);
          return;
        }
        const res = await api.setupAdmin(passcode);
        onSuccess(res.session);
      } else {
        const res = await api.loginAdmin(passcode);
        onSuccess(res.session);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#16050b] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#d4c0c7] hover:text-[#f3d27d] mb-6"
        >
          <ArrowLeft className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} />
          <span>{t(lang, 'backHome')}</span>
        </button>

        <div className="qg-surface-elevated rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <QG14Emblem className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#faf5f0]">
                {mode === 'token'
                  ? t(lang, 'tokenLoginTitle')
                  : isSetup
                    ? t(lang, 'setupAdminTitle')
                    : t(lang, 'loginTitle')}
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#cbb8be] leading-relaxed mb-6">
            {mode === 'token'
              ? t(lang, 'tokenLoginPlaceholder')
              : isSetup
                ? t(lang, 'setupAdminSubtitle')
                : t(lang, 'loginSubtitle')}
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'token' ? (
              <div>
                <label
                  htmlFor="access-token-input"
                  className="block text-xs font-semibold text-[#f0cb72] mb-1.5"
                >
                  {t(lang, 'tokenLoginTitle')}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#a89098] absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="access-token-input"
                    type="text"
                    required
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder="xxxxxxxxxxxxxxxxxxxx"
                    className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 ps-10 pe-3 py-3 text-sm font-mono text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="passcode-input"
                    className="block text-xs font-semibold text-[#f0cb72] mb-1.5"
                  >
                    {t(lang, 'passcodeLabel')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#a89098] absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="passcode-input"
                      type="password"
                      required
                      minLength={isSetup ? 4 : 1}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 ps-10 pe-3 py-3 text-sm text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
                    />
                  </div>
                </div>
                {isSetup && (
                  <div>
                    <label
                      htmlFor="confirm-passcode-input"
                      className="block text-xs font-semibold text-[#f0cb72] mb-1.5"
                    >
                      {t(lang, 'confirmPasscodeLabel')}
                    </label>
                    <input
                      id="confirm-passcode-input"
                      type="password"
                      required
                      minLength={4}
                      value={confirmPasscode}
                      onChange={(e) => setConfirmPasscode(e.target.value)}
                      className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 px-3 py-3 text-sm text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            {error && (
              <div className="rounded-lg bg-[#be123c]/20 border border-[#fb7185]/50 px-3.5 py-2.5 text-xs text-[#fecdd3]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold qg-gold-button disabled:opacity-60 mt-1"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {mode === 'token'
                  ? t(lang, 'enterPortalBtn')
                  : isSetup
                    ? t(lang, 'createPasscodeBtn')
                    : t(lang, 'signInBtn')}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
