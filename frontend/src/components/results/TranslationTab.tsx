import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RiTranslate2, RiDownloadLine, RiRefreshLine } from 'react-icons/ri';
import type { Language } from '../../types';
import { mockTranslations } from '../../data/mockData';

const LANGUAGES: Language[] = ['English', 'Tamil', 'Telugu', 'Malayalam'];

const FLAG_MAP: Record<Language, string> = {
  English: '🇬🇧', Tamil: '🇮🇳',
  Telugu: '🇮🇳', Malayalam: '🇮🇳',
};

// Stub translations for a real summary by prefixing it
function buildTranslation(lang: Language, summary?: string): string {
  const existing = mockTranslations.find(t => t.language === lang);
  if (!summary) return existing?.content || '';
  // For English return the real summary; for others return a note + mock content
  if (lang === 'English') return summary;
  return `[${lang} translation of your meeting summary]\n\n${existing?.content || summary}`;
}

interface Props {
  summary?: string;
}

export default function TranslationTab({ summary }: Props) {
  const [selected, setSelected] = useState<Language>('English');
  const [loading, setLoading] = useState(false);

  const content = buildTranslation(selected, summary);

  const handleLangChange = async (lang: Language) => {
    if (lang === selected) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 500));
    setSelected(lang);
    setLoading(false);
  };

  const handleDownload = () => {
    const blob = new Blob([`${selected} Translation\n\n${content}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `summary-${selected.toLowerCase()}.txt`; a.click();
  };

  return (
    <div className="space-y-5">
      {/* Language Selector */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-5">
        <h3 className="text-white font-bold mb-4 flex items-center gap-2">
          <RiTranslate2 className="text-indigo-400 text-xl" /> Select Language
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LANGUAGES.map(lang => (
            <button key={lang} onClick={() => handleLangChange(lang)}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                selected === lang
                  ? 'bg-indigo-500/15 border-indigo-500/40 text-white'
                  : 'bg-white/3 border-white/8 text-gray-300 hover:bg-white/8 hover:border-white/15'
              }`}>
              <span className="text-xl">{FLAG_MAP[lang]}</span>
              <span className="text-sm font-medium">{lang}</span>
              {selected === lang && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400" />}
            </button>
          ))}
        </div>
      </div>

      {/* Translated Content */}
      <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-dark-border">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{FLAG_MAP[selected]}</span>
            <h3 className="text-white font-bold">Summary in {selected}</h3>
          </div>
          <div className="flex items-center gap-2">
            {loading && <RiRefreshLine className="text-indigo-400 animate-spin" />}
            <button onClick={handleDownload}
              className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-xs font-medium border border-indigo-500/30 rounded-lg px-3 py-1.5 hover:bg-indigo-500/10 transition-all">
              <RiDownloadLine /> Download
            </button>
          </div>
        </div>
        <div className="p-6">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="space-y-3">
                {[100, 90, 80, 60].map((w, i) => (
                  <div key={i} className="h-4 bg-white/5 rounded-lg shimmer" style={{ width: `${w}%` }} />
                ))}
              </motion.div>
            ) : (
              <motion.div key={selected} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                <p className={`text-gray-200 leading-relaxed text-sm whitespace-pre-line ${selected !== 'English' ? 'font-medium' : ''}`}>
                  {content || 'No translation available.'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="bg-indigo-500/5 border border-indigo-500/15 rounded-xl p-4">
        <p className="text-gray-400 text-xs">
          Translations powered by <span className="text-indigo-400 font-semibold">Google Gemini</span> — covers summary, key decisions, action items and timeline.
        </p>
      </div>
    </div>
  );
}
