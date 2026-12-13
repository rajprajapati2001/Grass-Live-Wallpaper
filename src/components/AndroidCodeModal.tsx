import React, { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import {
  MODERN_ANDROID_KOTLIN_CODE,
  MODERN_ANDROID_SHADER_CODE,
} from '../data/androidPortCode';

interface AndroidCodeModalProps {
  open: boolean;
  onClose: () => void;
}

export const AndroidCodeModal: React.FC<AndroidCodeModalProps> = ({
  open,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'kotlin' | 'shader'>('kotlin');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const code =
    activeTab === 'kotlin'
      ? MODERN_ANDROID_KOTLIN_CODE
      : MODERN_ANDROID_SHADER_CODE;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API fallback ignored if restricted
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="android-code-title"
    >
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-slate-950 border border-white/15 shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 id="android-code-title" className="text-base font-semibold">
              Modern Android 14+ Wallpaper Port
            </h2>
            <p className="text-xs text-white/60 mt-0.5">
              Kotlin WallpaperService + OpenGL ES 3.0 delta-time renderer replacing RenderScript
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close code modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-2.5 bg-white/5 border-b border-white/10">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('kotlin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] ${
                activeTab === 'kotlin'
                  ? 'bg-lime-400 text-slate-950'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              GrassWallpaperService.kt
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shader')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] ${
                activeTab === 'shader'
                  ? 'bg-lime-400 text-slate-950'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              grass_blade.frag
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium transition-colors min-h-[36px]"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-lime-300" />
                <span className="text-lime-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <pre className="p-5 overflow-auto drawer-scroll text-xs leading-relaxed font-mono text-slate-200 flex-1 bg-slate-950">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};
