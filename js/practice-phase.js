const { useState, useEffect } = React;

window.PracticePhase = function PracticePhase({
  items,
  allItems,
  selectedBook,
  practiceSubMode,
  setPracticeSubMode,
  masteryMap,
  stats,
  onRecordProgress
}) {
  const modes = [
    { id: 'mcq', label: 'Çoktan Seçmeli', icon: 'help-circle', desc: 'Konuyu, numarayı, özel ismi veya tarihi seçin' },
    { id: 'tf', label: 'Doğru / Yanlış', icon: 'check-circle-2', desc: 'Konu veya telif tarihi eşleşmesini test edin' },
    { id: 'fill', label: 'Boşluk Doldurma', icon: 'file-text', desc: 'Risale numarasını, özel ismini veya tarihini yazın' },
    { id: 'match', label: 'Eşleştirme Oyunu', icon: 'shuffle', desc: 'Karışık verilen risale numaraları ile konularını eşleştirin' }
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {modes.map((m) => {
          const active = practiceSubMode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setPracticeSubMode(m.id)}
              className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                active
                  ? 'bg-stone-900 text-amber-50 border-stone-900 shadow-md'
                  : 'bg-white text-stone-800 border-stone-200 hover:border-amber-400'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-xl ${active ? 'bg-amber-500/20 text-amber-300' : 'bg-stone-100 text-stone-700'}`}>
                  <Icon name={m.icon} className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                {active && (
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    Aktif
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-bold text-xs sm:text-base">{m.label}</h3>
                <p className={`text-[11px] sm:text-xs mt-1 line-clamp-2 ${active ? 'text-stone-300' : 'text-stone-500'}`}>
                  {m.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white px-4 sm:px-5 py-3 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-1.5 text-amber-700 font-bold text-xs sm:text-sm">
            <Icon name="flame" className="w-4 h-4 text-amber-600" />
            <span>Seri: {stats.streak}</span>
          </div>
          <div className="h-4 w-px bg-stone-200" />
          <div className="text-xs sm:text-sm text-stone-600">
            Kapsam: <strong className="text-stone-900">{selectedBook}</strong> ({items.length} risale)
          </div>
        </div>
        <div className="text-[11px] sm:text-xs text-stone-500">
          Hatalı cevaplar tekrar havuzunda önceliklendirilir.
        </div>
      </div>

      {practiceSubMode === 'mcq' && (
        <MultipleChoiceQuiz
          items={items}
          allItems={allItems}
          selectedBook={selectedBook}
          masteryMap={masteryMap}
          onRecordProgress={onRecordProgress}
        />
      )}

      {practiceSubMode === 'tf' && (
        <TrueFalseQuiz
          items={items}
          allItems={allItems}
          selectedBook={selectedBook}
          onRecordProgress={onRecordProgress}
        />
      )}

      {practiceSubMode === 'fill' && (
        <FillInTheBlankQuiz
          items={items}
          selectedBook={selectedBook}
          onRecordProgress={onRecordProgress}
        />
      )}

      {practiceSubMode === 'match' && (
        <MatchingGame
          items={items}
          selectedBook={selectedBook}
          onRecordProgress={onRecordProgress}
        />
      )}
    </div>
  );
};

window.MultipleChoiceQuiz = function MultipleChoiceQuiz({ items, allItems, selectedBook, masteryMap, onRecordProgress }) {
  const [question, setQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [recentIds, setRecentIds] = useState([]);

  const generateQuestion = () => {
    if (!items || items.length < 2) return;
    const pool = items.filter((i) => !recentIds.includes(i.id));
    const activePool = pool.length > 0 ? pool : items;

    const weightedPool = [];
    activePool.forEach((item) => {
      const lvl = masteryMap[item.id]?.level || 0;
      const weight = 4 - lvl;
      for (let w = 0; w < weight; w++) weightedPool.push(item);
    });

    const target = weightedPool[Math.floor(Math.random() * weightedPool.length)];
    setRecentIds((prev) => [...prev.slice(-8), target.id]);

    const availableTypes = ['topicToNumber', 'numberToTopic'];
    if (target.spokenNum) availableTypes.push('topicToSpokenNum');
    if (target.name) {
      availableTypes.push('nameToNumber', 'numberToName');
      if (target.spokenNum) availableTypes.push('nameToSpokenNum');
    }
    if (target.date) availableTypes.push('numberToDate');
    const qType = availableTypes[Math.floor(Math.random() * availableTypes.length)];

    let options = [];
    if (qType === 'numberToDate') {
      const distinctDateItems = [];
      const seenDates = new Set([target.date]);
      const dateCandidates = shuffleArray(allItems.filter((i) => i.id !== target.id && i.date));
      for (const cand of dateCandidates) {
        if (!seenDates.has(cand.date)) {
          seenDates.add(cand.date);
          distinctDateItems.push(cand);
        }
        if (distinctDateItems.length === 3) break;
      }
      options = shuffleArray([target, ...distinctDateItems]);
    } else if (qType === 'numberToName') {
      const distinctNameItems = [];
      const seenNames = new Set([target.name]);
      const nameCandidates = shuffleArray(
        allItems.filter((i) => i.id !== target.id && i.name && i.book === target.book)
      );
      const fallbackNameCandidates = shuffleArray(
        allItems.filter((i) => i.id !== target.id && i.name)
      );
      for (const cand of [...nameCandidates, ...fallbackNameCandidates]) {
        if (!seenNames.has(cand.name)) {
          seenNames.add(cand.name);
          distinctNameItems.push(cand);
        }
        if (distinctNameItems.length === 3) break;
      }
      options = shuffleArray([target, ...distinctNameItems]);
    } else if (qType === 'topicToSpokenNum' || qType === 'nameToSpokenNum') {
      const distinctSpokenItems = [];
      const seenSpoken = new Set([target.spokenNum || target.number]);
      const sameBookSpoken = shuffleArray(
        allItems.filter((i) => i.id !== target.id && (i.spokenNum || i.number) && i.book === target.book)
      );
      const fallbackSpoken = shuffleArray(
        allItems.filter((i) => i.id !== target.id && (i.spokenNum || i.number))
      );
      for (const cand of [...sameBookSpoken, ...fallbackSpoken]) {
        const label = cand.spokenNum || cand.number;
        if (!seenSpoken.has(label)) {
          seenSpoken.add(label);
          distinctSpokenItems.push(cand);
        }
        if (distinctSpokenItems.length === 3) break;
      }
      options = shuffleArray([target, ...distinctSpokenItems]);
    } else {
      const sameBookOthers = allItems.filter((i) => i.id !== target.id && i.book === target.book);
      const distractorSource = sameBookOthers.length >= 3 ? sameBookOthers : allItems.filter((i) => i.id !== target.id);
      const distractors = shuffleArray(distractorSource).slice(0, 3);
      options = shuffleArray([target, ...distractors]);
    }

    setQuestion({ target, qType, options });
    setSelectedOption(null);
  };

  useEffect(() => {
    generateQuestion();
  }, [selectedBook, items.length]);

  if (!question) return null;

  const { target, qType, options } = question;
  const isAnswered = selectedOption !== null;

  // Konu soruluyorsa (numberToTopic, topicToSpokenNum) -> isim (name) gizli kalır
  // İsim soruluyorsa (nameToNumber, numberToName, nameToSpokenNum) -> konu (topic) gizli kalır
  // Numara/tarih soruluyorsa -> konu ve isim birlikte verilmez
  const showNameInPrompt = isAnswered || qType === 'nameToNumber' || qType === 'nameToSpokenNum';
  const showTopicInPrompt =
    isAnswered ||
    qType === 'numberToTopic' ||
    qType === 'topicToSpokenNum' ||
    (qType === 'numberToDate' && !target.name);

  const handleSelect = (optionItem) => {
    if (isAnswered) return;
    setSelectedOption(optionItem.id);
    const isCorrect = optionItem.id === target.id;
    onRecordProgress(target.id, isCorrect);
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl p-5 sm:p-8 border border-stone-200 shadow-sm space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between">
        <span className={`text-xs font-bold px-3 py-1 rounded-full border ${BOOK_THEMES[target.book].badge}`}>
          {target.book} Fihristi
        </span>
        <span className="text-xs font-semibold text-stone-400">Çoktan Seçmeli</span>
      </div>

      <div className="space-y-2">
        {qType === 'topicToNumber' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Aşağıdaki konu hangi risalede yer almaktadır?
            </p>
            <blockquote className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200 text-stone-800 font-serif text-base sm:text-lg leading-relaxed">
              "{target.topic}"
            </blockquote>
          </>
        )}

        {qType === 'topicToSpokenNum' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Aşağıdaki konunun yer aldığı risalenin sözel numarası nedir?
            </p>
            <blockquote className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200 text-stone-800 font-serif text-base sm:text-lg leading-relaxed">
              "{target.topic}"
            </blockquote>
          </>
        )}

        {qType === 'numberToTopic' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Bu risalenin temel konusu aşağıdakilerden hangisidir?
            </p>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200 flex flex-wrap items-center gap-2.5">
              <span className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
                {target.spokenNum || target.number}
              </span>
              {showNameInPrompt && target.name && (
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-sm font-semibold">
                  {target.name}
                </span>
              )}
              {target.date && (
                <span className="text-xs text-stone-500">({target.date})</span>
              )}
            </div>
          </>
        )}

        {qType === 'numberToName' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Bu risalenin özel ismi aşağıdakilerden hangisidir?
            </p>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
                  {target.spokenNum || target.number}
                </span>
                {target.date && (
                  <span className="text-xs text-stone-500">({target.date})</span>
                )}
              </div>
              {showTopicInPrompt && (
                <p className="text-xs sm:text-sm text-stone-600">{target.topic}</p>
              )}
            </div>
          </>
        )}

        {qType === 'nameToNumber' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              "{target.name}" olarak bilinen risale hangisidir?
            </p>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200 space-y-2">
              <h3 className="text-2xl font-serif font-bold text-stone-900">{target.name}</h3>
              {showTopicInPrompt && (
                <p className="text-xs sm:text-sm text-stone-600">{target.topic}</p>
              )}
            </div>
          </>
        )}

        {qType === 'nameToSpokenNum' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              "{target.name}" özel ismine sahip risalenin sözel numarası nedir?
            </p>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200 space-y-2">
              <h3 className="text-2xl font-serif font-bold text-stone-900">{target.name}</h3>
              {showTopicInPrompt && (
                <p className="text-xs sm:text-sm text-stone-600">{target.topic}</p>
              )}
            </div>
          </>
        )}

        {qType === 'numberToDate' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Bu risale hangi tarihte telif edilmiştir?
            </p>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#faf7f2] border border-stone-200 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
                  {target.spokenNum || target.number}
                </span>
                {showNameInPrompt && target.name && (
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-sm font-semibold">
                    {target.name}
                  </span>
                )}
              </div>
              {showTopicInPrompt && (
                <p className="text-xs sm:text-sm text-stone-600">{target.topic}</p>
              )}
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
        {options.map((opt, idx) => {
          const isThisCorrect = opt.id === target.id;
          const isThisSelected = selectedOption === opt.id;
          const showOptionName = Boolean(opt.name) && (qType === 'numberToName' || isAnswered);
          const optionSpokenLabel =
            qType === 'topicToSpokenNum' || qType === 'nameToSpokenNum'
              ? (opt.spokenNum || opt.number)
              : (opt.spokenNum || opt.number);

          let btnStyle = 'bg-white border-stone-200 hover:border-amber-500 hover:bg-amber-50/30 text-stone-800';
          if (isAnswered) {
            if (isThisCorrect) {
              btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-500/20';
            } else if (isThisSelected) {
              btnStyle = 'bg-rose-50 border-rose-500 text-rose-950';
            } else {
              btnStyle = 'bg-stone-50 border-stone-200 text-stone-400 opacity-70';
            }
          }

          return (
            <button
              key={opt.id}
              onClick={() => handleSelect(opt)}
              disabled={isAnswered}
              className={`w-full p-3.5 sm:p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 ${btnStyle}`}
            >
              <span className="w-7 h-7 rounded-lg bg-stone-100 text-stone-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {String.fromCharCode(65 + idx)}
              </span>
              <div className="flex-1">
                {qType === 'numberToTopic' ? (
                  <p className="text-sm leading-relaxed">{opt.topic}</p>
                ) : qType === 'numberToName' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif font-bold text-base">{opt.name}</span>
                    {isAnswered && (
                      <span className="text-xs px-2 py-0.5 rounded bg-stone-100 text-stone-600">
                        {opt.spokenNum || opt.number}
                      </span>
                    )}
                  </div>
                ) : qType === 'numberToDate' ? (
                  <div className="flex items-center gap-2">
                    <Icon name="calendar" className="w-4 h-4 text-amber-700" />
                    <span className="font-serif font-bold text-base">{opt.date}</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif font-bold text-base">{optionSpokenLabel}</span>
                    {showOptionName && (
                      <span className="text-xs px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-medium">
                        {opt.name}
                      </span>
                    )}
                    {opt.date && (
                      <span className="text-xs text-stone-400">• {opt.date}</span>
                    )}
                  </div>
                )}
              </div>
              {isAnswered && isThisCorrect && <Icon name="check-circle-2" className="w-5 h-5 text-emerald-600 mt-0.5" />}
              {isAnswered && isThisSelected && !isThisCorrect && <Icon name="x-circle" className="w-5 h-5 text-rose-600 mt-0.5" />}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 animate-fade-in">
          <div className="text-sm space-y-1">
            {selectedOption === target.id ? (
              <p className="font-bold text-emerald-800 flex items-center gap-1.5">
                <Icon name="sparkles" className="w-4 h-4" />
                <span>Tebrikler! Doğru eşleştirme.</span>
              </p>
            ) : (
              <p className="font-bold text-rose-800">
                Doğru Cevap:{' '}
                <span className="underline">
                  {qType === 'numberToDate'
                    ? target.date
                    : qType === 'numberToName'
                    ? target.name
                    : qType === 'numberToTopic'
                    ? target.topic
                    : (target.spokenNum || target.number)}
                </span>
              </p>
            )}
            <p className="text-xs text-stone-600">
              <strong>{target.spokenNum || target.number}</strong> ({target.number})
              {target.name ? ` • ${target.name}` : ''}
              {target.date ? ` • Telif: ${target.date}` : ''}
            </p>
            {qType !== 'numberToTopic' && qType !== 'topicToSpokenNum' && (
              <p className="text-xs text-stone-500 leading-relaxed">{target.topic}</p>
            )}
          </div>

          <button
            onClick={generateQuestion}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Sonraki Soru</span>
            <Icon name="arrow-right" className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

window.TrueFalseQuiz = function TrueFalseQuiz({ items, allItems, selectedBook, onRecordProgress }) {
  const [statement, setStatement] = useState(null);
  const [userChoice, setUserChoice] = useState(null);

  const generateStatement = () => {
    if (!items || items.length === 0) return;
    const target = items[Math.floor(Math.random() * items.length)];
    const isTrue = Math.random() > 0.5;
    const askDate = Boolean(target.date) && Math.random() > 0.55;

    if (askDate) {
      let displayedDate = target.date;
      if (!isTrue) {
        const otherDates = Array.from(
          new Set(allItems.filter((i) => i.date && i.date !== target.date).map((i) => i.date))
        );
        displayedDate = otherDates[Math.floor(Math.random() * otherDates.length)] || '1926';
      }
      setStatement({ target, isTrue, askDate: true, displayedDate, displayedTopic: target.topic, fakeItem: null });
      setUserChoice(null);
      return;
    }

    let displayedTopic = target.topic;
    let fakeItem = null;

    if (!isTrue) {
      const others = allItems.filter((i) => i.id !== target.id && i.book === target.book);
      const pool = others.length > 0 ? others : allItems.filter((i) => i.id !== target.id);
      fakeItem = pool[Math.floor(Math.random() * pool.length)];
      displayedTopic = fakeItem.topic;
    }

    setStatement({ target, isTrue, askDate: false, displayedDate: target.date, displayedTopic, fakeItem });
    setUserChoice(null);
  };

  useEffect(() => {
    generateStatement();
  }, [selectedBook, items.length]);

  if (!statement) return null;

  const { target, isTrue, askDate, displayedDate, displayedTopic, fakeItem } = statement;
  const answered = userChoice !== null;

  const handleGuess = (guess) => {
    if (answered) return;
    setUserChoice(guess);
    onRecordProgress(target.id, guess === isTrue);
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl p-5 sm:p-8 border border-stone-200 shadow-sm space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between">
        <span className={`text-xs font-bold px-3 py-1 rounded-full border ${BOOK_THEMES[target.book].badge}`}>
          {target.book} Fihristi
        </span>
        <span className="text-xs font-semibold text-stone-400">Doğru / Yanlış</span>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#faf7f2] border border-stone-200 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
            {target.spokenNum || target.number}
          </span>
          {answered && target.name && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
              {target.name}
            </span>
          )}
          <span className="text-xs sm:text-sm text-stone-500">
            {askDate ? 'telif tarihi hakkındaki aşağıdaki bilgi doğru mudur?' : 'hakkındaki aşağıdaki bilgi doğru mudur?'}
          </span>
        </div>

        {askDate ? (
          <div className="bg-white p-4 rounded-xl border border-stone-200/80 space-y-1.5">
            <p className="text-base sm:text-lg font-serif font-bold text-amber-900">
              Telif Tarihi: {displayedDate}
            </p>
            {answered && (
              <p className="text-xs sm:text-sm text-stone-600">"{target.topic}"</p>
            )}
          </div>
        ) : (
          <p className="text-base sm:text-lg font-serif text-stone-800 leading-relaxed bg-white p-4 rounded-xl border border-stone-200/80">
            "{displayedTopic}"
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <button
          onClick={() => handleGuess(true)}
          disabled={answered}
          className={`p-4 rounded-2xl border-2 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${
            answered
              ? isTrue
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : userChoice === true
                ? 'bg-rose-50 border-rose-500 text-rose-900'
                : 'bg-stone-50 border-stone-200 text-stone-400'
              : 'bg-white border-stone-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-stone-800'
          }`}
        >
          <Icon name="check-circle-2" className="w-5 h-5 text-emerald-600" />
          <span>DOĞRU</span>
        </button>

        <button
          onClick={() => handleGuess(false)}
          disabled={answered}
          className={`p-4 rounded-2xl border-2 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${
            answered
              ? !isTrue
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : userChoice === false
                ? 'bg-rose-50 border-rose-500 text-rose-900'
                : 'bg-stone-50 border-stone-200 text-stone-400'
              : 'bg-white border-stone-200 hover:border-rose-500 hover:bg-rose-50/40 text-stone-800'
          }`}
        >
          <Icon name="x-circle" className="w-5 h-5 text-rose-600" />
          <span>YANLIŞ</span>
        </button>
      </div>

      {answered && (
        <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between gap-2">
            <span className={`font-bold text-sm ${userChoice === isTrue ? 'text-emerald-800' : 'text-rose-800'}`}>
              {userChoice === isTrue ? 'Doğru Bildiniz!' : 'Yanlış Cevap!'}
            </span>
            <button
              onClick={generateStatement}
              className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <span>Yeni İfade</span>
              <Icon name="arrow-right" className="w-4 h-4" />
            </button>
          </div>
          {!isTrue && askDate && (
            <p className="text-xs sm:text-sm text-stone-600">
              <strong>Açıklama:</strong> <strong>{target.spokenNum || target.number}</strong> eserinin doğru telif tarihi <strong>{target.date}</strong> olmalıdır.
            </p>
          )}
          {!isTrue && !askDate && fakeItem && (
            <p className="text-xs sm:text-sm text-stone-600">
              <strong>Açıklama:</strong> Verilen konu aslında <strong>{fakeItem.spokenNum || fakeItem.number}</strong> ({fakeItem.book}) risalesine aittir. <strong>{target.spokenNum || target.number}</strong> ise: <em>"{target.topic}"</em>
            </p>
          )}
        </div>
      )}
    </div>
  );
};

window.FillInTheBlankQuiz = function FillInTheBlankQuiz({ items, selectedBook, onRecordProgress }) {
  const [challenge, setChallenge] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [result, setResult] = useState(null);

  const createChallenge = () => {
    if (!items || items.length === 0) return;
    const target = items[Math.floor(Math.random() * items.length)];
    // Soru tipleri:
    // - 'spokenNumFromTopic': konu verilir, spokenNum (Örn: Birinci Söz) sorulur (isim gizli)
    // - 'spokenNumFromName': özel isim verilir, spokenNum sorulur (konu gizli)
    // - 'number': numara sorulur
    // - 'name': özel isim sorulur (konu gizli)
    // - 'date': telif tarihi sorulur
    const candidates = ['number'];
    if (target.spokenNum) {
      candidates.push('spokenNumFromTopic');
      if (target.name) candidates.push('spokenNumFromName');
    }
    if (target.name) candidates.push('name');
    if (target.date) candidates.push('date');
    const askType = candidates[Math.floor(Math.random() * candidates.length)];

    setChallenge({ target, askType });
    setInputValue('');
    setResult(null);
  };

  useEffect(() => {
    createChallenge();
  }, [selectedBook, items.length]);

  if (!challenge) return null;

  const { target, askType } = challenge;
  const answered = result !== null;

  const normalizeTr = (str) =>
    str
      .toLocaleLowerCase('tr-TR')
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()']/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim() || answered) return;

    const userNorm = normalizeTr(inputValue);
    let isCorrect = false;

    if (askType === 'date') {
      const targetDateNorm = normalizeTr(target.date);
      isCorrect = targetDateNorm.includes(userNorm) && userNorm.length >= 4;
    } else if (askType === 'name') {
      const nameNorm = normalizeTr(target.name);
      isCorrect = Boolean(nameNorm) && (userNorm === nameNorm || (nameNorm.includes(userNorm) && userNorm.length >= 3));
    } else if (askType === 'spokenNumFromTopic' || askType === 'spokenNumFromName') {
      const spokenNorm = target.spokenNum ? normalizeTr(target.spokenNum) : '';
      const fullNorm = normalizeTr(target.number);
      isCorrect = Boolean(spokenNorm && userNorm === spokenNorm) || userNorm === fullNorm;
    } else {
      const numMatch = target.number.match(/^(\d+)/);
      const onlyDigits = numMatch ? numMatch[1] : '';
      const fullNorm = normalizeTr(target.number);
      const spokenNorm = target.spokenNum ? normalizeTr(target.spokenNum) : '';

      if (
        userNorm === fullNorm ||
        (spokenNorm && userNorm === spokenNorm) ||
        (onlyDigits && userNorm === onlyDigits)
      ) {
        isCorrect = true;
      }
    }

    setResult(isCorrect ? 'correct' : 'wrong');
    onRecordProgress(target.id, isCorrect);
  };

  const correctAnswerText =
    askType === 'date'
      ? target.date
      : askType === 'name'
      ? target.name
      : `${target.spokenNum || target.number} (${target.number})`;

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl p-5 sm:p-8 border border-stone-200 shadow-sm space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between">
        <span className={`text-xs font-bold px-3 py-1 rounded-full border ${BOOK_THEMES[target.book].badge}`}>
          {target.book} Fihristi
        </span>
        <span className="text-xs font-semibold text-stone-400">Boşluk Doldurma</span>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#faf7f2] border border-stone-200 space-y-3.5">
        {askType === 'spokenNumFromTopic' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Aşağıdaki Konunun Sözel Numarasını Yazın (Örn: Birinci Söz)
            </p>
            <div className="text-base sm:text-xl font-serif text-stone-900 leading-relaxed">
              <span className="inline-block px-3 py-0.5 mx-1 rounded-lg bg-amber-200/70 border-b-2 border-amber-700 font-bold text-amber-950">
                [ Sözel Numara ? ]
              </span>
              <span> — "{target.topic}"</span>
              {/* Konudan spokenNum sorulurken özel isim cevaplanana kadar gizli kalır */}
              {answered && target.name && (
                <p className="text-xs sm:text-sm text-stone-600 mt-2 font-sans">Özel İsim: {target.name}</p>
              )}
            </div>
          </>
        )}

        {askType === 'spokenNumFromName' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Bu Özel İsme Sahip Risalenin Sözel Numarasını Yazın
            </p>
            <div className="text-base sm:text-xl font-serif text-stone-900 leading-relaxed">
              <strong>{target.name}</strong> risalesinin sözel numarası{' '}
              <span className="inline-block px-3 py-0.5 mx-1 rounded-lg bg-amber-200/70 border-b-2 border-amber-700 font-bold text-amber-950">
                [ Sözel Numara ? ]
              </span>{' '}
              dir.
              {/* İsimden spokenNum sorulurken konu cevaplanana kadar gizli kalır */}
              {answered && (
                <p className="text-xs sm:text-sm text-stone-600 mt-2 font-sans">Konusu: {target.topic}</p>
              )}
            </div>
          </>
        )}

        {askType === 'number' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Boş Bırakılan Risale Numarasını Tamamlayın
            </p>
            <div className="text-base sm:text-xl font-serif text-stone-900 leading-relaxed">
              <span className="inline-block px-3 py-0.5 mx-1 rounded-lg bg-amber-200/70 border-b-2 border-amber-700 font-bold text-amber-950">
                [ ? . {target.book === 'Sözler' ? 'Söz' : target.book === 'Mektubat' ? 'Mektup' : target.book === 'Lemalar' ? 'Lema' : 'Şua'} ]
              </span>
              {answered && target.name && (
                <span className="font-semibold text-stone-700"> ({target.name})</span>
              )}
              {!target.name && (
                <span> — "{target.topic}"</span>
              )}
              {answered && target.name && (
                <p className="text-xs sm:text-sm text-stone-600 mt-2 font-sans">Konusu: {target.topic}</p>
              )}
            </div>
          </>
        )}

        {askType === 'name' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Bu Risalenin Özel İsmini Yazın
            </p>
            <div className="text-base sm:text-xl font-serif text-stone-900 leading-relaxed">
              <strong>{target.spokenNum || target.number}</strong> eserinin özel ismi{' '}
              <span className="inline-block px-3 py-0.5 mx-1 rounded-lg bg-amber-200/70 border-b-2 border-amber-700 font-bold text-amber-950">
                [ Özel İsim ? ]
              </span>{' '}
              dir.
              {answered && (
                <p className="text-xs sm:text-sm text-stone-600 mt-2 font-sans">Konusu: {target.topic}</p>
              )}
            </div>
          </>
        )}

        {askType === 'date' && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Bu Risalenin Telif Tarihini Yazın
            </p>
            <div className="text-base sm:text-xl font-serif text-stone-900 leading-relaxed">
              <strong>{target.spokenNum || target.number}</strong> eseri{' '}
              <span className="inline-block px-3 py-0.5 mx-1 rounded-lg bg-amber-200/70 border-b-2 border-amber-700 font-bold text-amber-950">
                [ Yıl ? ]
              </span>{' '}
              tarihinde telif edilmiştir.
              {answered && (
                <>
                  {target.name && <span className="font-semibold text-stone-700"> ({target.name})</span>}
                  <p className="text-xs sm:text-sm text-stone-600 mt-2 font-sans">Konusu: {target.topic}</p>
                </>
              )}
            </div>
          </>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          inputMode={askType === 'date' ? 'numeric' : 'text'}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={answered}
          placeholder={
            askType === 'spokenNumFromTopic' || askType === 'spokenNumFromName'
              ? `Örn: ${target.spokenNum || 'Onuncu Söz'}`
              : askType === 'number'
              ? `Örn: 10 veya ${target.spokenNum || target.number}`
              : askType === 'name'
              ? 'Örn: Haşir Risalesi'
              : 'Örn: 1932'
          }
          className="flex-1 px-4 py-3 rounded-xl border-2 border-stone-300 focus:border-amber-600 focus:outline-none text-base font-medium bg-white"
        />
        {!answered ? (
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm transition-colors"
          >
            Kontrol Et
          </button>
        ) : (
          <button
            type="button"
            onClick={createChallenge}
            className="px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Sonraki</span>
            <Icon name="arrow-right" className="w-4 h-4" />
          </button>
        )}
      </form>

      {answered && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 animate-fade-in ${
            result === 'correct'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
          }`}
        >
          <Icon
            name={result === 'correct' ? 'check-circle-2' : 'alert-circle'}
            className={`w-5 h-5 ${result === 'correct' ? 'text-emerald-600' : 'text-rose-600'}`}
          />
          <div className="text-sm">
            {result === 'correct' ? (
              <p className="font-bold">Harika! Tam isabet.</p>
            ) : (
              <p>
                <strong>Doğru Cevap:</strong> {correctAnswerText}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

window.MatchingGame = function MatchingGame({ items, selectedBook, onRecordProgress }) {
  const [roundItems, setRoundItems] = useState([]);
  const [rightColumn, setRightColumn] = useState([]);
  const [selectedLeft, setSelectedLeft] = useState(null);
  const [matchedIds, setMatchedIds] = useState([]);
  const [wrongPair, setWrongPair] = useState(null);

  const startNewRound = () => {
    if (!items || items.length === 0) return;
    const sample = shuffleArray(items).slice(0, Math.min(5, items.length));
    setRoundItems(sample);
    setRightColumn(shuffleArray(sample));
    setSelectedLeft(null);
    setMatchedIds([]);
    setWrongPair(null);
  };

  useEffect(() => {
    startNewRound();
  }, [selectedBook, items.length]);

  const handleRightClick = (rightItem) => {
    if (!selectedLeft || matchedIds.includes(rightItem.id)) return;

    if (selectedLeft === rightItem.id) {
      setMatchedIds((prev) => [...prev, rightItem.id]);
      setSelectedLeft(null);
      setWrongPair(null);
      onRecordProgress(rightItem.id, true);
    } else {
      setWrongPair({ left: selectedLeft, right: rightItem.id });
      onRecordProgress(selectedLeft, false);
      setTimeout(() => {
        setWrongPair(null);
        setSelectedLeft(null);
      }, 650);
    }
  };

  const isRoundComplete = roundItems.length > 0 && matchedIds.length === roundItems.length;

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-8 border border-stone-200 shadow-sm space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900">
            Numara &amp; Konu Eşleştirme
          </h3>
          <p className="text-xs sm:text-sm text-stone-500">
            Önce bir risale numarası seçin, ardından karşılık gelen konusuna dokunun. ({matchedIds.length}/{roundItems.length} eşleşti)
          </p>
        </div>

        <button
          onClick={startNewRound}
          className="self-start sm:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs sm:text-sm font-semibold transition-colors"
        >
          <Icon name="refresh-cw" className="w-4 h-4" />
          <span>Yeni Eşleştirme Seti</span>
        </button>
      </div>

      {isRoundComplete ? (
        <div className="p-8 sm:p-10 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4 animate-fade-in">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <Icon name="trophy" className="w-7 h-7" />
          </div>
          <h4 className="text-xl font-serif font-bold text-emerald-950">
            Tüm Eşleştirmeler Tamamlandı!
          </h4>
          <p className="text-sm text-emerald-800 max-w-md mx-auto">
            Bu turdaki {roundItems.length} risale maddesini başarıyla eşleştirdiniz. Yeni sorulardan oluşan yeni bir eşleştirme setine geçebilirsiniz.
          </p>
          <button
            onClick={startNewRound}
            className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm transition-colors"
          >
            Yeni Eşleştirme Sorularına Geç
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          <div className="md:col-span-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-400 px-1">
              1. Risale Numarası
            </p>
            <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
              {roundItems.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                const isSelected = selectedLeft === item.id;
                const isWrong = wrongPair?.left === item.id;

                return (
                  <button
                    key={item.id}
                    disabled={isMatched}
                    onClick={() => setSelectedLeft(item.id)}
                    className={`w-full p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-all flex items-center justify-between ${
                      isMatched
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 opacity-60 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-500 text-rose-900'
                        : isSelected
                        ? 'bg-amber-900 border-amber-900 text-amber-50 shadow-md scale-[1.01]'
                        : 'bg-[#faf7f2] border-stone-200 hover:border-amber-500 text-stone-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-serif font-bold text-sm sm:text-base truncate">{item.spokenNum || item.number}</div>
                      {isMatched && item.name && (
                        <div className="text-[11px] sm:text-xs mt-0.5 truncate text-emerald-700">
                          {item.name}
                        </div>
                      )}
                    </div>
                    {isMatched && <Icon name="check" className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-8 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-400 px-1">
              2. Konu Özeti {selectedLeft ? '• Şimdi eşleşen konuya dokunun' : ''}
            </p>
            <div className="space-y-2">
              {rightColumn.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                const isWrong = wrongPair?.right === item.id;

                return (
                  <button
                    key={item.id}
                    disabled={isMatched || !selectedLeft}
                    onClick={() => handleRightClick(item)}
                    className={`w-full p-3.5 rounded-2xl border-2 text-left transition-all text-xs sm:text-sm leading-relaxed ${
                      isMatched
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 opacity-60 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-500 text-rose-900'
                        : selectedLeft
                        ? 'bg-white border-stone-300 hover:border-amber-600 hover:bg-amber-50/40 text-stone-800 cursor-pointer'
                        : 'bg-white border-stone-200 text-stone-600 cursor-not-allowed'
                    }`}
                  >
                    {item.topic}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};