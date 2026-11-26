const { useMemo } = React;

window.StatsPhase = function StatsPhase({
  items,
  masteryMap,
  stats,
  user,
  syncStatus,
  isStandalone,
  onOpenAuth,
  onOpenInstallModal,
  onResetAll,
  onSelectBookAndLearn
}) {
  const bookStats = useMemo(() => {
    return ['Sözler', 'Mektubat', 'Lemalar', 'Şualar'].map((book) => {
      const bookItems = items.filter((i) => i.book === book);
      const mastered = bookItems.filter((i) => (masteryMap[i.id]?.level || 0) >= 3).length;
      const inProgress = bookItems.filter((i) => {
        const lvl = masteryMap[i.id]?.level || 0;
        return lvl > 0 && lvl < 3;
      }).length;
      const percent = Math.round((mastered / bookItems.length) * 100);
      return { book, total: bookItems.length, mastered, inProgress, percent };
    });
  }, [items, masteryMap]);

  const accuracy = stats.totalAnswered > 0
    ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
    : 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-emerald-100 text-emerald-800">
            <Icon name="cloud-check" className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900">
                {user.email || 'Kayıtlı Bulut Hesabı'}
              </h3>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700">
                {syncStatus}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1 break-all">
              UID: {user.uid} • Verileriniz Cloud Firestore üzerinde otomatik yedekleniyor.
            </p>
          </div>
        </div>
        <button
          onClick={onOpenAuth}
          className="w-full sm:w-auto shrink-0 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <Icon name="settings" className="w-4 h-4 text-amber-300" />
          <span>Hesabı Yönet</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-stone-400">Ezberlenen Risale</p>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 mt-1">
            {bookStats.reduce((acc, b) => acc + b.mastered, 0)}{' '}
            <span className="text-xs sm:text-sm font-sans font-normal text-stone-500">/ {items.length}</span>
          </p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-stone-400">Doğruluk Oranı</p>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-emerald-800 mt-1">
            %{accuracy}
          </p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-stone-400">Çözülen Soru</p>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 mt-1">
            {stats.totalAnswered}
          </p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-stone-400">En Yüksek Seri</p>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-amber-700 mt-1 flex items-center gap-1.5">
            <Icon name="flame" className="w-5 h-5 sm:w-6 sm:h-6 text-amber-500" />
            <span>{stats.bestStreak}</span>
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-serif font-bold text-stone-900">
              Külliyat Bazında Ezber Durumu
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Her bir risale maddesi 3 ustalık seviyesine ulaştığında "Ezberlendi" statüsüne geçer.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!isStandalone && (
              <button
                onClick={onOpenInstallModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-950 border border-amber-300 hover:bg-amber-100 transition-colors"
              >
                <Icon name="smartphone" className="w-3.5 h-3.5" />
                <span>Ana Ekrana Ekle</span>
              </button>
            )}
            <button
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100 transition-colors"
            >
              <Icon name="trash-2" className="w-3.5 h-3.5" />
              <span>İlerlemeyi Sıfırla</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookStats.map((b) => {
            const theme = BOOK_THEMES[b.book];
            return (
              <div
                key={b.book}
                className="p-4 sm:p-5 rounded-2xl border border-stone-200 bg-[#faf7f2]/60 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${theme.badge}`}>
                      {b.book}
                    </span>
                    <h4 className="text-base font-bold text-stone-900 mt-2">
                      {b.mastered} / {b.total} Risale Ezberlendi
                    </h4>
                  </div>
                  <span className="text-2xl font-serif font-bold text-stone-800">
                    %{b.percent}
                  </span>
                </div>

                <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden flex">
                  <div
                    style={{ width: `${b.percent}%` }}
                    className="bg-emerald-600 h-full transition-all duration-500"
                  />
                  <div
                    style={{ width: `${Math.round((b.inProgress / b.total) * 100)}%` }}
                    className="bg-amber-400 h-full transition-all duration-500"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>Pekiştirilen: {b.inProgress} madde</span>
                  <button
                    onClick={() => onSelectBookAndLearn(b.book)}
                    className="font-semibold text-stone-900 hover:underline flex items-center gap-1"
                  >
                    <span>Fihriste Git</span>
                    <Icon name="chevron-right" className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};