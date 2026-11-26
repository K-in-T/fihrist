const { useState, useEffect, useMemo, useRef } = React;

window.AudioListenPhase = function AudioListenPhase({ items, selectedBook }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [rate, setRate] = useState(1.0);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState('');

  const activeItemRef = useRef(null);
  const audioElRef = useRef(null);
  const isPlayingRef = useRef(false);
  const autoAdvanceRef = useRef(true);
  const rateRef = useRef(1.0);
  const playlistRef = useRef([]);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { autoAdvanceRef.current = autoAdvance; }, [autoAdvance]);
  useEffect(() => {
    rateRef.current = rate;
    if (audioElRef.current) {
      audioElRef.current.playbackRate = rate;
    }
  }, [rate]);

  const stopAudio = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.onended = null;
      audioElRef.current.ontimeupdate = null;
      audioElRef.current.onloadedmetadata = null;
      audioElRef.current.onerror = null;
      audioElRef.current = null;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  };

  const playlist = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLocaleLowerCase('tr-TR');
    return items.filter(
      (item) =>
        item.number.toLocaleLowerCase('tr-TR').includes(q) ||
        (item.spokenNum || '').toLocaleLowerCase('tr-TR').includes(q) ||
        item.name.toLocaleLowerCase('tr-TR').includes(q) ||
        item.topic.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [items, searchQuery]);

  useEffect(() => {
    playlistRef.current = playlist;
    setCurrentIndex(0);
    setAudioError('');
    stopAudio();
  }, [items]);

  useEffect(() => {
    playlistRef.current = playlist;
  }, [playlist]);

  useEffect(() => {
    return () => stopAudio();
  }, []);

  const playItemAtIndex = async (idx) => {
    const list = playlistRef.current;
    if (!list || idx < 0 || idx >= list.length) {
      stopAudio();
      return;
    }

    stopAudio();
    setAudioError('');
    setCurrentIndex(idx);

    const item = list[idx];
    const audio = new Audio(item.audioSrc);
    audio.playbackRate = rateRef.current;
    audioElRef.current = audio;

    audio.onloadedmetadata = () => {
      setDuration(audio.duration || 0);
    };

    audio.ontimeupdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };

    audio.onended = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      if (isPlayingRef.current && autoAdvanceRef.current) {
        const nextIdx = idx + 1;
        if (nextIdx < playlistRef.current.length) {
          setTimeout(() => {
            playItemAtIndex(nextIdx);
          }, 400);
        }
      }
    };

    audio.onerror = () => {
      setIsPlaying(false);
      setAudioError(`Ses dosyası bulunamadı: ${item.audioSrc}`);
    };

    try {
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      setIsPlaying(false);
      setAudioError(`Ses oynatılamadı (${item.audioSrc}). Dosyanın audio klasöründe olduğunu kontrol edin.`);
    }
  };

  const handleTogglePlay = () => {
    if (audioElRef.current && !audioError) {
      if (isPlaying) {
        audioElRef.current.pause();
        setIsPlaying(false);
      } else {
        audioElRef.current.play().then(() => setIsPlaying(true)).catch(() => playItemAtIndex(currentIndex));
      }
    } else {
      playItemAtIndex(currentIndex);
    }
  };

  const handleSeek = (e) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioElRef.current) {
      audioElRef.current.currentTime = nextTime;
    }
  };

  const handleNext = () => {
    if (playlist.length === 0) return;
    const next = (currentIndex + 1) % playlist.length;
    if (isPlaying) playItemAtIndex(next);
    else {
      stopAudio();
      setAudioError('');
      setCurrentIndex(next);
    }
  };

  const handlePrev = () => {
    if (playlist.length === 0) return;
    const prev = (currentIndex - 1 + playlist.length) % playlist.length;
    if (isPlaying) playItemAtIndex(prev);
    else {
      stopAudio();
      setAudioError('');
      setCurrentIndex(prev);
    }
  };

  const formatSec = (sec) => {
    if (!sec || Number.isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [currentIndex]);

  const currentItem = playlist[currentIndex] || playlist[0];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {currentItem ? (
        <div className="bg-white rounded-3xl p-5 sm:p-7 border-2 border-amber-200/80 shadow-md space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-sky-100 text-sky-900 text-xs font-bold uppercase tracking-wider">
                Ses Kaydı ({currentItem.id}.mp3)
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${BOOK_THEMES[currentItem.book].badge}`}>
                {currentItem.book}
              </span>
              {currentItem.date && (
                <span className="text-xs text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                  {currentItem.date}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isPlaying && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Oynatılıyor...
                </span>
              )}
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700">
                {currentIndex + 1} / {playlist.length}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200/90 space-y-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-rose-950">
                {currentItem.spokenNum || currentItem.number}
              </h2>
              {currentItem.name && (
                <span className="text-sm font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-lg">
                  {currentItem.name}
                </span>
              )}
            </div>
            <p className="text-sm sm:text-base text-stone-800 leading-relaxed">
              {currentItem.topic}
            </p>
          </div>

          {/* İlerleme Çubuğu */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              disabled={!duration}
              className="w-full accent-rose-900 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-stone-500">
              <span>{formatSec(currentTime)}</span>
              <span>{formatSec(duration)}</span>
            </div>
          </div>

          {audioError && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-center gap-2">
              <Icon name="alert-circle" className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{audioError}</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 sm:gap-5">
            <button
              onClick={handlePrev}
              title="Önceki Risale"
              className="p-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
            >
              <Icon name="skip-back" className="w-5 h-5" />
            </button>

            <button
              onClick={handleTogglePlay}
              className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-rose-900 to-amber-900 hover:from-rose-950 hover:to-amber-950 text-amber-50 font-bold text-sm sm:text-base shadow-lg flex items-center gap-2.5 transition-all"
            >
              <Icon name={isPlaying ? 'pause' : 'play'} className="w-5 h-5" />
              <span>{isPlaying ? 'Duraklat' : 'Dinlemeye Başla'}</span>
            </button>

            <button
              onClick={handleNext}
              title="Sonraki Risale"
              className="p-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
            >
              <Icon name="skip-forward" className="w-5 h-5" />
            </button>
          </div>

          <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-stone-500">Hız:</span>
              {[0.85, 1.0, 1.15, 1.3].map((r) => (
                <button
                  key={r}
                  onClick={() => setRate(r)}
                  className={`px-2.5 py-1 rounded-lg font-bold border transition-all ${
                    rate === r
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-700 border-stone-200'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>

            <button
              onClick={() => setAutoAdvance(!autoAdvance)}
              className={`px-3 py-1.5 rounded-lg font-semibold border flex items-center gap-1.5 transition-all ${
                autoAdvance
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-stone-50 text-stone-500 border-stone-200'
              }`}
            >
              <Icon name="repeat" className="w-3.5 h-3.5" />
              <span>Sırayla Devam: {autoAdvance ? 'Açık' : 'Kapalı'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-10 text-center border border-stone-200">
          <p className="text-stone-500">Seçili filtrede dinlenecek kayıt bulunamadı.</p>
        </div>
      )}

      {/* Oynatma Listesi */}
      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-3.5 bg-stone-50 border-b border-stone-200">
          <div className="relative">
            <Icon name="search" className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentIndex(0);
              }}
              placeholder={`${selectedBook} içinde dinlemek istediğiniz risaleyi arayın...`}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:border-amber-600"
            />
          </div>
        </div>

        <div className="divide-y divide-stone-100 max-h-[460px] overflow-y-auto">
          {playlist.map((item, idx) => {
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={item.id}
                ref={isCurrent ? activeItemRef : null}
                onClick={() => playItemAtIndex(idx)}
                className={`w-full p-4 text-left transition-colors flex items-start gap-3.5 ${
                  isCurrent ? 'bg-amber-50/90' : 'hover:bg-stone-50'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    isCurrent ? 'bg-rose-900 text-amber-50' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  <Icon name={isCurrent && isPlaying ? 'volume-2' : 'play'} className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif font-bold text-stone-900 text-sm sm:text-base">
                      {item.spokenNum || item.number}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${BOOK_THEMES[item.book].badge}`}>
                      {item.book}
                    </span>
                    <span className="text-[11px] font-mono text-stone-400">
                      {item.id}.mp3
                    </span>
                    {item.name && (
                      <span className="text-xs font-semibold text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded">
                        {item.name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    {item.topic}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};