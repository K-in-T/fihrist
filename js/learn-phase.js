const { useState, useEffect, useMemo, useRef } = React;

window.LearnPhase = function LearnPhase({
  items,
  masteryMap,
  learnSubMode,
  setLearnSubMode,
  onSetManualMastery,
  onStartPractice
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [hideTopics, setHideTopics] = useState(false);
  const [revealedIds, setRevealedIds] = useState({});

  const searchedItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLocaleLowerCase('tr-TR');
    return items.filter(
      (item) =>
        item.number.toLocaleLowerCase('tr-TR').includes(q) ||
        item.name.toLocaleLowerCase('tr-TR').includes(q) ||
        item.topic.toLocaleLowerCase('tr-TR').includes(q) ||
        item.date.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [items, searchQuery]);

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-rose-100 text-rose-900 text-xs font-bold uppercase tracking-wider">
              1. Aşama: Kavrama
            </span>
            <h2 className="text-base sm:text-lg font-serif font-bold text-stone-900">
              Hangi Konu Hangi Numarada?
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            Fihrist listesinden veya bilgi kartlarından risale numaralarını, özel isimlerini ve konularını inceleyip ezberleyin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-stone-100 p-1 rounded-xl border border-stone-200 flex-1 sm:flex-initial">
            <button
              onClick={() => setLearnSubMode('table')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                learnSubMode === 'table'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Icon name="file-text" className="w-4 h-4" />
              <span>Fihrist Listesi</span>
            </button>
            <button
              onClick={() => setLearnSubMode('flashcards')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                learnSubMode === 'flashcards'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Icon name="layers" className="w-4 h-4" />
              <span>Ezber Kartları</span>
            </button>
          </div>

          <button
            onClick={onStartPractice}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <span>Alıştırmalara Geç</span>
            <Icon name="arrow-right" className="w-4 h-4" />
          </button>
        </div>
      </div>

      {learnSubMode === 'table' && (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="p-3.5 sm:p-4 bg-stone-50/80 border-b border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Icon name="search" className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Numara, risale ismi, konu veya tarih ara..."
                className="w-full pl-10 pr-8 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-600"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="Aramayı temizle"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                >
                  <Icon name="x" className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setHideTopics(!hideTopics);
                  setRevealedIds({});
                }}
                className={`w-full sm:w-auto flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                  hideTopics
                    ? 'bg-amber-900 text-amber-50 border-amber-900'
                    : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                }`}
              >
                <Icon name={hideTopics ? 'eye' : 'eye-off'} className="w-4 h-4" />
                <span>{hideTopics ? 'Konuları Göster' : 'Ezber İçin Konuları Gizle'}</span>
              </button>
            </div>
          </div>

          {searchedItems.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-stone-500 font-medium">Seçilen kriterlere uygun fihrist kaydı bulunamadı.</p>
            </div>
          ) : (
            <>
              <div className="md:hidden divide-y divide-stone-200/80">
                {searchedItems.map((item) => {
                  const theme = BOOK_THEMES[item.book];
                  const mastery = masteryMap[item.id]?.level || 0;
                  const isConcealed = hideTopics && !revealedIds[item.id];

                  return (
                    <div key={item.id} className="p-4 space-y-2.5 bg-white active:bg-amber-50/30 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-serif font-bold text-stone-900 text-base">
                            {item.number}
                          </span>
                          <span className={`text-[11px] px-2 py-0.5 rounded border font-medium ${theme.badge}`}>
                            {item.book}
                          </span>
                          {item.date && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md">
                              <Icon name="calendar" className="w-3 h-3 text-stone-400" />
                              {item.date}
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => onSetManualMastery(item.id, mastery >= 3 ? 1 : 3)}
                          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                            mastery >= 3
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : mastery > 0
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : 'bg-white text-stone-500 border-stone-200'
                          }`}
                        >
                          {mastery >= 3 ? (
                            <>
                              <Icon name="check-circle-2" className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Ezber</span>
                            </>
                          ) : mastery > 0 ? (
                            <>
                              <Icon name="sparkles" className="w-3.5 h-3.5 text-amber-600" />
                              <span>Sürüyor</span>
                            </>
                          ) : (
                            <span>Yeni</span>
                          )}
                        </button>
                      </div>

                      {item.name && (
                        <div>
                          <span className="font-semibold text-xs text-amber-950 bg-amber-100/70 border border-amber-200/80 px-2.5 py-1 rounded-lg inline-block">
                            {item.name}
                          </span>
                        </div>
                      )}

                      <div>
                        {isConcealed ? (
                          <button
                            onClick={() => toggleReveal(item.id)}
                            className="w-full text-left py-2.5 px-3 rounded-xl bg-stone-100 active:bg-amber-100/70 border border-dashed border-stone-300 text-stone-600 text-xs font-medium flex items-center gap-2"
                          >
                            <Icon name="eye" className="w-4 h-4 text-amber-700 shrink-0" />
                            <span>Konuyu hatırlamaya çalışın, görmek için dokunun...</span>
                          </button>
                        ) : (
                          <p
                            onClick={() => hideTopics && toggleReveal(item.id)}
                            className={`text-sm text-stone-700 leading-relaxed ${hideTopics ? 'cursor-pointer' : ''}`}
                          >
                            {item.topic}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-stone-100/80 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-stone-600">
                      <th className="py-3.5 px-4 w-36">Numara</th>
                      <th className="py-3.5 px-4 w-48">Özel İsim</th>
                      <th className="py-3.5 px-4">Muhteva / Konu Özeti</th>
                      <th className="py-3.5 px-4 w-28">Tarih</th>
                      <th className="py-3.5 px-4 w-32 text-right">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {searchedItems.map((item) => {
                      const theme = BOOK_THEMES[item.book];
                      const mastery = masteryMap[item.id]?.level || 0;
                      const isConcealed = hideTopics && !revealedIds[item.id];

                      return (
                        <tr key={item.id} className="hover:bg-amber-50/40 transition-colors">
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex flex-col gap-1">
                              <span className="font-serif font-bold text-stone-900 text-base">
                                {item.number}
                              </span>
                              <span className={`inline-block w-fit text-[11px] px-2 py-0.5 rounded border font-medium ${theme.badge}`}>
                                {item.book}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-top">
                            {item.name ? (
                              <span className="font-semibold text-stone-800 bg-stone-100 px-2.5 py-1 rounded-lg inline-block">
                                {item.name}
                              </span>
                            ) : (
                              <span className="text-stone-400 italic text-xs">—</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top">
                            {isConcealed ? (
                              <button
                                onClick={() => toggleReveal(item.id)}
                                className="w-full text-left py-2 px-3 rounded-lg bg-stone-100 hover:bg-amber-100/70 border border-dashed border-stone-300 text-stone-500 text-xs font-medium flex items-center gap-2 transition-colors"
                              >
                                <Icon name="eye" className="w-3.5 h-3.5 text-amber-700" />
                                <span>Konuyu hatırlamaya çalışın, görmek için dokunun...</span>
                              </button>
                            ) : (
                              <p
                                onClick={() => hideTopics && toggleReveal(item.id)}
                                className={`text-stone-700 leading-relaxed ${hideTopics ? 'cursor-pointer' : ''}`}
                              >
                                {item.topic}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            {item.date ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 bg-stone-100 px-2.5 py-1 rounded-md">
                                <Icon name="calendar" className="w-3 h-3 text-stone-400" />
                                {item.date}
                              </span>
                            ) : (
                              <span className="text-stone-400 text-xs">—</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top text-right">
                            <button
                              onClick={() => onSetManualMastery(item.id, mastery >= 3 ? 1 : 3)}
                              title={mastery >= 3 ? 'Ezberlendi (Geri almak için tıkla)' : 'Ezberlendi olarak işaretle'}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                                mastery >= 3
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : mastery > 0
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-white text-stone-500 border-stone-200 hover:border-stone-400'
                              }`}
                            >
                              {mastery >= 3 ? (
                                <>
                                  <Icon name="check-circle-2" className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Ezber</span>
                                </>
                              ) : mastery > 0 ? (
                                <>
                                  <Icon name="sparkles" className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Sürüyor</span>
                                </>
                              ) : (
                                <span>Yeni</span>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {learnSubMode === 'flashcards' && (
        <FlashcardDeck
          items={searchedItems}
          masteryMap={masteryMap}
          onSetManualMastery={onSetManualMastery}
        />
      )}
    </div>
  );
};

window.FlashcardDeck = function FlashcardDeck({ items, masteryMap, onSetManualMastery }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [promptSide, setPromptSide] = useState('number');
  const [deckItems, setDeckItems] = useState(items);
  const touchStartX = useRef(null);

  useEffect(() => {
    setDeckItems(items);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [items]);

  if (deckItems.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
        <p className="text-stone-600">Bu filtrede gösterilecek kart bulunamadı.</p>
      </div>
    );
  }

  const currentItem = deckItems[currentIndex] || deckItems[0];
  const theme = BOOK_THEMES[currentItem.book];
  const mastery = masteryMap[currentItem.id]?.level || 0;

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % deckItems.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + deckItems.length) % deckItems.length);
  };

  const handleShuffle = () => {
    setIsFlipped(false);
    setDeckItems(shuffleArray(deckItems));
    setCurrentIndex(0);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 55) {
      if (deltaX < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white p-3.5 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-stone-500 hidden sm:inline">Soru Yönü:</span>
          <button
            onClick={() => { setPromptSide('number'); setIsFlipped(false); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              promptSide === 'number' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'
            }`}
          >
            Numara → Konu
          </button>
          <button
            onClick={() => { setPromptSide('topic'); setIsFlipped(false); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              promptSide === 'topic' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'
            }`}
          >
            Konu → Numara
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShuffle}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors"
          >
            <Icon name="shuffle" className="w-3.5 h-3.5" />
            <span>Karıştır</span>
          </button>
          <span className="text-xs font-bold text-stone-600 bg-stone-100 px-2.5 py-1.5 rounded-lg">
            {currentIndex + 1} / {deckItems.length}
          </span>
        </div>
      </div>

      <div
        onClick={() => setIsFlipped(!isFlipped)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="cursor-pointer bg-white rounded-3xl border-2 border-stone-200/90 hover:border-amber-400 shadow-md transition-all min-h-[320px] p-5 sm:p-10 flex flex-col justify-between select-none"
      >
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-bold px-3 py-1 rounded-full border ${theme.badge}`}>
            {currentItem.book}
          </span>
          <span className="text-[11px] sm:text-xs font-medium text-stone-400 flex items-center gap-1">
            <Icon name="rotate-ccw" className="w-3.5 h-3.5" />
            <span>Çevirmek için dokun • Kaydır</span>
          </span>
        </div>

        <div className="my-6 text-center space-y-4">
          {!isFlipped ? (
            promptSide === 'number' ? (
              <>
                <p className="text-xs uppercase tracking-widest text-stone-400 font-bold">
                  Risale Numarası
                </p>
                <h3 className="text-3xl sm:text-5xl font-serif font-bold text-stone-900">
                  {currentItem.number}
                </h3>
                {currentItem.name && (
                  <p className="text-base sm:text-lg font-medium text-amber-800">
                    ({currentItem.name})
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-xs uppercase tracking-widest text-stone-400 font-bold">
                  Bu Konu Hangi Risalededir?
                </p>
                <p className="text-base sm:text-xl font-serif text-stone-800 leading-relaxed max-w-2xl mx-auto">
                  "{currentItem.topic}"
                </p>
              </>
            )
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="inline-flex flex-wrap items-center justify-center gap-2">
                <span className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
                  {currentItem.number}
                </span>
                {currentItem.name && (
                  <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-900 text-sm font-semibold">
                    {currentItem.name}
                  </span>
                )}
                {currentItem.date && (
                  <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-xs font-medium">
                    Telif: {currentItem.date}
                  </span>
                )}
              </div>
              <div className="h-px bg-stone-200 w-24 mx-auto" />
              <p className="text-sm sm:text-lg text-stone-700 leading-relaxed max-w-2xl mx-auto">
                {currentItem.topic}
              </p>
            </div>
          )}
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-stone-100"
        >
          <div className="flex items-center justify-between sm:justify-start gap-2 order-2 sm:order-1">
            <button
              onClick={handlePrev}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-semibold transition-colors"
            >
              <Icon name="chevron-left" className="w-4 h-4" />
              <span>Önceki</span>
            </button>
            <button
              onClick={handleNext}
              className="sm:hidden flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-semibold transition-colors"
            >
              <span>Sonraki</span>
              <Icon name="chevron-right" className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 order-1 sm:order-2">
            <button
              onClick={() => {
                onSetManualMastery(currentItem.id, 1);
                handleNext();
              }}
              className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs sm:text-sm font-semibold transition-colors"
            >
              Tekrar Etmeliyim
            </button>
            <button
              onClick={() => {
                onSetManualMastery(currentItem.id, 3);
                handleNext();
              }}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Icon name="check" className="w-4 h-4" />
              <span>{mastery >= 3 ? 'Ezberlendi ✓' : 'Ezberledim'}</span>
            </button>
          </div>

          <button
            onClick={handleNext}
            className="hidden sm:flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-semibold transition-colors order-3"
          >
            <span>Sonraki</span>
            <Icon name="chevron-right" className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};