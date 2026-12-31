'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  TranslatableText,
  ContentSelector,
  TRANSLATION_MODES,
  TranslationMode,
  saveInputText,
  getStoredInputText,
  saveViewState,
  getStoredViewState,
  saveReadingScrollY,
  getReadingScrollY,
  saveLastTranslatedRange,
  getLastTranslatedRange,
  clearReadingScrollY,
  clearLastTranslatedRange,
  takeTextFromUrl,
  type LastTranslatedRange,
} from '@/modules/reader';
import {
  SessionSummary,
  SESSION_CONTENT_SNIPPET_LENGTH,
  saveSessionTranslations,
  getSessionTranslations,
  clearSessionTranslations,
  saveSessionStart,
  getSessionStart,
  clearSessionStart,
  type TranslationEvent,
} from '@/modules/session-history';

export default function ReadPage() {
  const [text, setText] = useState('');
  const [sourceLang, _setSourceLang] = useState<'en' | 'fi'>('fi');
  const [targetLang, _setTargetLang] = useState<'en' | 'fi'>('en');
  const [showInput, setShowInput] = useState(true);
  const [translationMode, setTranslationMode] = useState<TranslationMode>(TRANSLATION_MODES.BOTH);
  const [showContentSelector, setShowContentSelector] = useState(false);
  const [lastTranslatedRange, setLastTranslatedRange] = useState<LastTranslatedRange | null>(null);
  const [savedScrollY, setSavedScrollY] = useState<number | null>(null);
  const [hasRestoredScroll, setHasRestoredScroll] = useState(false);
  const [sessionTranslations, setSessionTranslations] = useState<TranslationEvent[]>([]);
  const [sessionStart, setSessionStart] = useState<number | null>(null);
  const [learningView, setLearningView] = useState<'reading' | 'overview'>('reading');

  const startReading = useCallback((newText: string) => {
    const now = Date.now();
    setText(newText);
    setShowInput(false);
    setShowContentSelector(false);
    saveInputText(newText);  // Save text as is
    saveViewState(false);
    setLastTranslatedRange(null);
    setSavedScrollY(null);
    setHasRestoredScroll(false);
    setSessionTranslations([]);
    setSessionStart(now);
    setLearningView('reading');
    clearReadingScrollY();
    clearLastTranslatedRange();
    clearSessionTranslations();
    saveSessionStart(now);
  }, []);

  // Load the linked or saved text and view state when component mounts
  useEffect(() => {
    const savedText = getStoredInputText();
    const textFromUrl = takeTextFromUrl();
    if (textFromUrl && textFromUrl !== savedText) {
      startReading(textFromUrl);
      return;
    }

    // Opening the link of the current text again continues where the reader left off
    if (textFromUrl) saveViewState(false);
    const savedViewState = getStoredViewState();
    const storedScrollY = getReadingScrollY();
    const storedLastTranslatedRange = getLastTranslatedRange();
    const storedTranslations = getSessionTranslations();
    const storedSessionStart = getSessionStart();
    
    if (savedText) {
      setText(savedText);
      // Only switch to learning mode if there's text and the user was previously in learning mode
      if (savedViewState === false && savedText.trim()) {
        setShowInput(false);
      }
    }

    if (storedScrollY !== null) {
      setSavedScrollY(storedScrollY);
    }

    if (storedLastTranslatedRange) {
      setLastTranslatedRange(storedLastTranslatedRange);
    }

    if (storedTranslations.length > 0) {
      setSessionTranslations(storedTranslations);
    }

    if (storedSessionStart !== null) {
      setSessionStart(storedSessionStart);
    }
  }, [startReading]);

  // A `#text=` link opened in a tab that already shows the reader doesn't reload the page
  useEffect(() => {
    const handleHashChange = () => {
      const textFromUrl = takeTextFromUrl();
      if (!textFromUrl) return;
      if (textFromUrl === getStoredInputText()) {
        setText(textFromUrl);
        setShowInput(false);
        saveViewState(false);
        return;
      }
      startReading(textFromUrl);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [startReading]);

  useEffect(() => {
    if (showInput) return;
    if (savedScrollY === null) return;
    if (hasRestoredScroll) return;

    requestAnimationFrame(() => {
      window.scrollTo(0, savedScrollY);
      setHasRestoredScroll(true);
    });
  }, [showInput, savedScrollY, hasRestoredScroll]);

  const handleTranslatedRange = (range: LastTranslatedRange) => {
    setLastTranslatedRange(range);
    saveLastTranslatedRange(range);
    saveReadingScrollY(window.scrollY);
  };

  const handleWordTranslated = useCallback(
    (word: string, translation: string, type: 'hover' | 'selection', sentence?: string) => {
      const event: TranslationEvent = {
        word,
        translation,
        sourceLang,
        targetLang,
        type,
        sentence,
        timestamp: Date.now(),
      };
      setSessionTranslations((prev) => {
        const updated = [...prev, event];
        saveSessionTranslations(updated);
        return updated;
      });
    },
    [sourceLang, targetLang]
  );

  const handleSwapLanguages = () => {
    const temp = sourceLang;
    _setSourceLang(targetLang);
    _setTargetLang(temp);
    setText('');
    setShowInput(true);
    setLastTranslatedRange(null);
    setSavedScrollY(null);
    setHasRestoredScroll(false);
    setSessionTranslations([]);
    setSessionStart(null);
    setLearningView('reading');
    saveViewState(true);
    clearReadingScrollY();
    clearLastTranslatedRange();
    clearSessionTranslations();
    clearSessionStart();
  };

  const handleSubmit = () => {
    if (text) startReading(text);  // Don't trim() — preserve whitespace exactly as entered
  };

  const handleClear = () => {
    setText('');
    setShowInput(true);
    setLastTranslatedRange(null);
    setSavedScrollY(null);
    setHasRestoredScroll(false);
    setSessionTranslations([]);
    setSessionStart(null);
    setLearningView('reading');
    saveInputText('');
    saveViewState(true);
    clearReadingScrollY();
    clearLastTranslatedRange();
    clearSessionTranslations();
    clearSessionStart();
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);  // Store text exactly as typed
    saveInputText(newText);
  };

  
  
  const handleContentSelect = (content: string) => {
    setText(content);
    saveInputText(content);
    setShowContentSelector(false);
    setLastTranslatedRange(null);
    setSavedScrollY(null);
    setHasRestoredScroll(false);
    clearReadingScrollY();
    clearLastTranslatedRange();
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="w-full min-h-screen mx-auto md:max-w-4xl p-4 sm:p-6 md:p-8">
        <div className="space-y-4 md:space-y-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 text-center">
            Finnish Learning Assistant
          </h1>
          
          <div className="flex flex-col gap-3 sm:gap-4">
            {/* Language Controls */}
            <div className="grid grid-cols-3 sm:flex items-center justify-center gap-2 sm:gap-4">
              <select
                value={sourceLang}
                onChange={(e) => _setSourceLang(e.target.value as 'en' | 'fi')}
                className="px-2 sm:px-4 py-2 text-sm sm:text-base rounded-lg border border-gray-200 
                  bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="fi">Finnish</option>
                <option value="en">English</option>
              </select>
              
              <button
                onClick={handleSwapLanguages}
                className="px-2 sm:px-4 py-2 rounded-lg bg-indigo-100 text-indigo-700 
                  hover:bg-indigo-200 transition-colors text-sm sm:text-base"
              >
                ↔️ Swap
              </button>
              
              <select
                value={targetLang}
                onChange={(e) => _setTargetLang(e.target.value as 'en' | 'fi')}
                className="px-2 sm:px-4 py-2 text-sm sm:text-base rounded-lg border border-gray-200 
                  bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="en">English</option>
                <option value="fi">Finnish</option>
              </select>
            </div>

            {/* Translation Mode */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 justify-center">
              <label className="text-sm sm:text-base text-gray-700">Translation Mode:</label>
              <select
                value={translationMode}
                onChange={(e) => setTranslationMode(e.target.value as TranslationMode)}
                className="w-full sm:w-auto px-2 sm:px-4 py-2 text-sm sm:text-base rounded-lg 
                  border border-gray-200 bg-white text-gray-700 
                  focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={TRANSLATION_MODES.BOTH}>Hover & Selection</option>
                <option value={TRANSLATION_MODES.HOVER}>Hover Only</option>
                <option value={TRANSLATION_MODES.SELECTION}>Selection Only</option>
                <option value={TRANSLATION_MODES.OFF}>Off</option>
              </select>
            </div>
          </div>

          {showInput ? (
            <div className="space-y-3 sm:space-y-4">
              {/* Content Selection */}
              {showContentSelector ? (
                <div className="mt-2">
                  <ContentSelector
                    onContentSelect={handleContentSelect}
                  />
                  <div className="mt-4 flex justify-center">
                    <button
                      onClick={() => setShowContentSelector(false)}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <textarea
                      value={text}
                      onChange={handleTextChange}
                      placeholder="Enter text to translate..."
                      className="w-full min-h-[150px] sm:min-h-[200px] p-4 sm:p-6 rounded-xl 
                        border-2 border-indigo-200 bg-white
                        focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 
                        text-gray-900 placeholder-gray-500
                        text-base sm:text-lg leading-relaxed shadow-inner
                        transition-all duration-200"
                      style={{ resize: 'none' }}
                    />
                    <div className="absolute bottom-2 right-2 text-xs sm:text-sm text-gray-600">
                      {text.length} characters
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
                    <button
                      onClick={() => setShowContentSelector(true)}
                      className="px-6 py-2.5 bg-indigo-100 text-indigo-700 rounded-lg 
                        hover:bg-indigo-200 transition-colors shadow-sm 
                        hover:shadow-md text-base sm:text-lg font-medium"
                    >
                      Select Content
                    </button>
                    <button
                      onClick={handleSubmit}
                      className="px-6 sm:px-8 py-2.5 sm:py-3 bg-indigo-600 
                        text-white rounded-lg hover:bg-indigo-700 
                        transition-all duration-200 shadow-md 
                        hover:shadow-lg disabled:opacity-50
                        disabled:cursor-not-allowed text-base sm:text-lg font-medium"
                      disabled={!text.trim()}
                    >
                      Start Learning
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {/* View Toggle Tabs */}
              <div className="flex rounded-xl overflow-hidden border-2 border-indigo-100 bg-indigo-50">
                <button
                  onClick={() => setLearningView('reading')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm sm:text-base font-medium transition-colors
                    ${learningView === 'reading'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-indigo-400 hover:text-indigo-600 hover:bg-indigo-100'}`}
                  aria-pressed={learningView === 'reading'}
                >
                  <span>📖</span> Reading
                </button>
                <button
                  onClick={() => setLearningView('overview')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm sm:text-base font-medium transition-colors
                    ${learningView === 'overview'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-indigo-400 hover:text-indigo-600 hover:bg-indigo-100'}`}
                  aria-pressed={learningView === 'overview'}
                >
                  <span>📊</span> Overview
                  {sessionTranslations.length > 0 && (
                    <span className="ml-1 text-xs bg-indigo-200 text-indigo-700 px-1.5 py-0.5 rounded-full">
                      {sessionTranslations.length}
                    </span>
                  )}
                </button>
              </div>

              {learningView === 'reading' ? (
                <>
                  {/* Reading Content */}
                  <div
                    id="reading-content"
                    className="p-4 sm:p-8 bg-gray-50 rounded-xl shadow-sm
                      border-2 border-gray-100 leading-relaxed
                      text-base sm:text-lg min-h-[150px] sm:min-h-[200px] whitespace-pre-wrap"
                  >
                    {/* Keyed by text: words keep their looked-up translation, so new text needs new words */}
                    <TranslatableText
                      key={text}
                      text={text}
                      sourceLang={sourceLang}
                      targetLang={targetLang}
                      translationMode={translationMode}
                      lastTranslatedRange={lastTranslatedRange}
                      onTranslatedRange={handleTranslatedRange}
                      onWordTranslated={handleWordTranslated}
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
                    <button
                      onClick={handleClear}
                      className="px-6 py-2.5 bg-gray-200 
                        text-gray-700 rounded-lg hover:bg-gray-300 
                        transition-colors shadow-sm hover:shadow-md 
                        text-base sm:text-lg font-medium"
                    >
                      Clear Text
                    </button>
                  </div>
                </>
              ) : (
                /* Overview / Session Summary */
                <div className="rounded-xl border-2 border-indigo-100 bg-white shadow-sm p-4 sm:p-6">
                  <SessionSummary
                    translations={sessionTranslations}
                    sessionStart={sessionStart}
                    sourceLang={sourceLang}
                    targetLang={targetLang}
                    contentSnippet={text.slice(0, SESSION_CONTENT_SNIPPET_LENGTH)}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {/* The subtitle-style selection popup now lives inside <TranslatableText>, mounted only in
          reading view — so it is naturally absent in input/overview mode. */}
    </main>
  );
}
