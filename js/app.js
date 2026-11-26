const { useState, useEffect, useMemo } = React;

function App() {
  const [masteryMap, setMasteryMap] = useState(DEFAULT_STATE.masteryMap);
  const [stats, setStats] = useState(DEFAULT_STATE.stats);

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('Bağlanıyor...');

  const [activePhase, setActivePhase] = useState('learn');
  const [selectedBook, setSelectedBook] = useState('Tümü');
  const [learnSubMode, setLearnSubMode] = useState('table');
  const [practiceSubMode, setPracticeSubMode] = useState('mcq');
  const [onlyWeakItems, setOnlyWeakItems] = useState(false);

  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const [confirmDialog, setConfirmDialog] = useState(null);

  const [toast, setToast] = useState(null);
  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let unsubscribeAuth = () => {};

    const setupAuth = async () => {
      const service = window.FirebaseService;
      if (!service) return;

      if (!service.isConfigured) {
        setAuthChecked(true);
        setSyncStatus('Firebase Yapılandırması Eksik');
        return;
      }

      try {
        await service.initAuth();
      } catch (err) {
        console.error('Başlangıç oturum hatası:', err);
      }

      unsubscribeAuth = service.onAuthStateChanged((currentUser) => {
        setUser(currentUser);
        setAuthChecked(true);
        if (!currentUser) {
          setMasteryMap(DEFAULT_STATE.masteryMap);
          setStats(DEFAULT_STATE.stats);
          setSyncStatus('Giriş Yapılmadı');
          setIsAuthModalOpen(false);
        } else {
          setSyncStatus('Firestore Bağlı');
        }
      });
    };

    if (window.FirebaseService) {
      setupAuth();
    } else {
      window.addEventListener('firebase-service-ready', setupAuth, { once: true });
    }

    return () => {
      unsubscribeAuth && unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const service = window.FirebaseService;
    if (!service || !service.isConfigured) return;

    setSyncStatus('Bulut Verisi Yükleniyor...');
    const unsubscribeSnapshot = service.subscribeUserData(
      user.uid,
      (cloudData) => {
        if (cloudData) {
          setMasteryMap(cloudData.masteryMap || {});
          setStats({ ...DEFAULT_STATE.stats, ...(cloudData.stats || {}) });
        }
        setSyncStatus('Firestore Eşitlendi');
      },
      () => {
        setSyncStatus('Senkronizasyon Hatası');
      }
    );

    return () => unsubscribeSnapshot && unsubscribeSnapshot();
  }, [user]);

  const persistToCloud = async (nextMastery, nextStats) => {
    const service = window.FirebaseService;
    if (!user || !service || !service.isConfigured) return;
    setSyncStatus('Buluta Kaydediliyor...');
    try {
      await service.saveUserData(user.uid, {
        masteryMap: nextMastery,
        stats: nextStats
      });
      setSyncStatus('Firestore Eşitlendi');
    } catch (err) {
      console.error('Firestore kayıt hatası:', err);
      setSyncStatus('Kayıt Hatası');
      showToast('Bulut kaydı sırasında bağlantı sorunu oluştu.');
    }
  };

  useEffect(() => {
    const standaloneMatch =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standaloneMatch);

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleTriggerNativeInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      showToast('Uygulama ana ekrana eklendi!');
      setIsInstallModalOpen(false);
    }
    setDeferredPrompt(null);
  };

  const recordItemProgress = (itemId, isCorrect) => {
    const prev = masteryMap[itemId] || { level: 0, correct: 0, wrong: 0 };
    const nextCorrect = isCorrect ? prev.correct + 1 : prev.correct;
    const nextWrong = !isCorrect ? prev.wrong + 1 : prev.wrong;

    const nextLevel = isCorrect
      ? Math.min(3, prev.level + 1)
      : Math.max(0, prev.level - 1);

    const updatedItem = {
      level: nextLevel,
      correct: nextCorrect,
      wrong: nextWrong,
      lastReviewed: Date.now()
    };

    const nextStreak = isCorrect ? stats.streak + 1 : 0;
    const nextBestStreak = Math.max(stats.bestStreak, nextStreak);
    const updatedStats = {
      totalAnswered: stats.totalAnswered + 1,
      totalCorrect: stats.totalCorrect + (isCorrect ? 1 : 0),
      streak: nextStreak,
      bestStreak: nextBestStreak
    };

    const nextMasteryMap = { ...masteryMap, [itemId]: updatedItem };
    setMasteryMap(nextMasteryMap);
    setStats(updatedStats);
    persistToCloud(nextMasteryMap, updatedStats);
  };

  const setManualMastery = (itemId, targetLevel) => {
    const prev = masteryMap[itemId] || { level: 0, correct: 0, wrong: 0 };
    const updatedItem = {
      ...prev,
      level: targetLevel,
      lastReviewed: Date.now()
    };
    const nextMasteryMap = { ...masteryMap, [itemId]: updatedItem };
    setMasteryMap(nextMasteryMap);
    persistToCloud(nextMasteryMap, stats);
    showToast(
      targetLevel === 3 ? 'Ezberlendi olarak işaretlendi.' : 'Tekrar listesine alındı.'
    );
  };

  const handleResetAll = () => {
    setConfirmDialog({
      title: 'İlerleme Sıfırlansın mı?',
      message: 'Hesabınızdaki tüm ezber durumu ve test istatistikleri sıfırlanacaktır.',
      onConfirm: () => {
        setMasteryMap(DEFAULT_STATE.masteryMap);
        setStats(DEFAULT_STATE.stats);
        persistToCloud(DEFAULT_STATE.masteryMap, DEFAULT_STATE.stats);
        setConfirmDialog(null);
        showToast('İlerleme verileri sıfırlandı.');
      }
    });
  };

  const handleLogout = async () => {
    try {
      await window.FirebaseService?.logout();
      setIsAuthModalOpen(false);
      showToast('Oturum kapatıldı.');
    } catch (err) {
      showToast('Çıkış yapılırken hata oluştu.');
    }
  };

  const filteredItems = useMemo(() => {
    return FIHRIST_DATA.filter((item) => {
      const bookMatch = selectedBook === 'Tümü' || item.book === selectedBook;
      if (!bookMatch) return false;
      if (onlyWeakItems) {
        const m = masteryMap[item.id];
        return !m || m.level < 3;
      }
      return true;
    });
  }, [selectedBook, onlyWeakItems, masteryMap]);

  const overallProgress = useMemo(() => {
    const total = FIHRIST_DATA.length;
    const mastered = FIHRIST_DATA.filter((i) => (masteryMap[i.id]?.level || 0) >= 3).length;
    const learning = FIHRIST_DATA.filter((i) => {
      const lvl = masteryMap[i.id]?.level || 0;
      return lvl > 0 && lvl < 3;
    }).length;
    return {
      total,
      mastered,
      learning,
      percent: Math.round((mastered / total) * 100)
    };
  }, [masteryMap]);

  const practicePool = useMemo(() => {
    const base = FIHRIST_DATA.filter((i) => selectedBook === 'Tümü' || i.book === selectedBook);
    if (onlyWeakItems) {
      const weak = base.filter((i) => (masteryMap[i.id]?.level || 0) < 3);
      return weak.length >= 4 ? weak : base;
    }
    return base;
  }, [selectedBook, onlyWeakItems, masteryMap]);

  const handlePhaseChange = (phase) => {
    setActivePhase(phase);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#faf7f2] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <img
          src="./app-icon.png"
          alt="Risale-i Nur Fihrist Akademisi İkonu"
          className="w-16 h-16 rounded-none shadow-lg object-cover animate-pulse"
        />
        <div>
          <h1 className="font-serif font-bold text-xl text-stone-900">Risale-i Nur Fihrist Akademisi</h1>
          <p className="text-xs text-stone-500 mt-1">Oturum durumu kontrol ediliyor...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#faf7f2] text-stone-800">
        {toast && (
          <div className="fixed bottom-6 right-4 left-4 sm:left-auto sm:right-5 z-[60] flex items-center justify-center sm:justify-start gap-2.5 px-4 py-3 rounded-xl shadow-lg border bg-stone-900 text-amber-50 border-stone-700 animate-fade-in">
            <Icon name="check-circle-2" className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-medium">{toast}</span>
          </div>
        )}
        <AuthScreen
          isOpen={true}
          onClose={() => {}}
          user={null}
          onLogout={handleLogout}
          allowDismiss={false}
          onSuccess={(msg) => {
            showToast(msg);
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf7f2] text-stone-800">
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 left-4 sm:left-auto sm:right-5 z-50 flex items-center justify-center sm:justify-start gap-2.5 px-4 py-3 rounded-xl shadow-lg border bg-stone-900 text-amber-50 border-stone-700 animate-fade-in">
          <Icon name="check-circle-2" className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {confirmDialog && (
        <div
          onClick={() => setConfirmDialog(null)}
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-6 border border-stone-200 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-800 flex items-center justify-center">
                <Icon name="alert-triangle" className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-lg text-stone-900">{confirmDialog.title}</h3>
            </div>
            <p className="text-sm text-stone-600 leading-relaxed">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-semibold"
              >
                Vazgeç
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2.5 rounded-xl bg-rose-800 hover:bg-rose-900 text-white text-sm font-semibold"
              >
                Evet, Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthScreen
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={user}
        onLogout={handleLogout}
        allowDismiss={true}
        onSuccess={(msg) => {
          setIsAuthModalOpen(false);
          showToast(msg);
        }}
      />

      <InstallGuideModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        onTriggerInstall={handleTriggerNativeInstall}
      />

      <header className="sticky top-0 z-30 bg-[#f5efe6]/95 backdrop-blur-md border-b border-stone-200/80 shadow-sm safe-top">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-2.5 md:py-3.5 gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="./app-icon.png"
                  alt="Risale-i Nur Fihrist Akademisi İkonu"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-none object-cover shadow-md shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-base sm:text-xl font-serif font-bold text-stone-900 tracking-tight leading-tight truncate">
                    Risale-i Nur Fihrist Akademisi
                  </h1>
                  <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5 flex items-center gap-1.5 truncate">
                    <span className="truncate">Sözler • Mektubat • Lemalar • Şualar</span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded bg-stone-200/70 text-stone-700 shrink-0">
                      <Icon name="cloud-check" className="w-3 h-3 text-emerald-700" />
                      {syncStatus}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border shadow-2xs transition-all bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border-emerald-300"
                >
                  <Icon name="user-check" className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="max-w-[110px] truncate">
                    {user.email ? user.email.split('@')[0] : 'Hesabım'}
                  </span>
                </button>

                {!isStandalone && (
                  <button
                    onClick={() => setIsInstallModalOpen(true)}
                    title="Telefon Ana Ekranına Ekle"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-900 hover:bg-amber-950 text-amber-50 text-xs font-semibold shadow-sm transition-all"
                  >
                    <Icon name="smartphone" className="w-3.5 h-3.5 text-amber-300" />
                    <span className="hidden sm:inline">Yükle</span>
                  </button>
                )}
              </div>
            </div>

            <nav className="hidden md:flex items-center bg-stone-200/70 p-1 rounded-xl">
              <button
                onClick={() => handlePhaseChange('learn')}
                className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activePhase === 'learn'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Icon name="book-open" className="w-4 h-4 text-rose-800" />
                <span>1. Öğrenme &amp; Fihrist</span>
              </button>
              <button
                onClick={() => handlePhaseChange('audio')}
                className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activePhase === 'audio'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Icon name="headphones" className="w-4 h-4 text-sky-800" />
                <span>Sesli Dinle</span>
              </button>
              <button
                onClick={() => handlePhaseChange('practice')}
                className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activePhase === 'practice'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Icon name="brain" className="w-4 h-4 text-emerald-800" />
                <span>2. Alıştırma &amp; Test</span>
              </button>
              <button
                onClick={() => handlePhaseChange('stats')}
                className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activePhase === 'stats'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Icon name="bar-chart-3" className="w-4 h-4 text-amber-700" />
                <span>İlerleme</span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs bg-amber-100 text-amber-900 font-bold">
                  %{overallProgress.percent}
                </span>
              </button>
            </nav>
          </div>

          <div className="flex items-center justify-between gap-2.5 py-2 border-t border-stone-200/60 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1.5">
              {BOOKS.map((book) => {
                const count = book === 'Tümü'
                  ? FIHRIST_DATA.length
                  : FIHRIST_DATA.filter((i) => i.book === book).length;
                const isSelected = selectedBook === book;
                return (
                  <button
                    key={book}
                    onClick={() => setSelectedBook(book)}
                    className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-stone-900 text-amber-50 shadow-sm'
                        : 'bg-white/80 text-stone-700 hover:bg-white border border-stone-200/80'
                    }`}
                  >
                    <span>{book}</span>
                    <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-stone-700 text-amber-200' : 'bg-stone-100 text-stone-500'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setOnlyWeakItems(!onlyWeakItems)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-all flex items-center gap-1.5 ${
                onlyWeakItems
                  ? 'bg-amber-100 border-amber-400 text-amber-950 font-semibold'
                  : 'bg-white/70 border-stone-200 text-stone-600 hover:bg-white'
              }`}
            >
              <Icon name="filter" className="w-3.5 h-3.5" />
              <span>
                Eksiklerim (
                {FIHRIST_DATA.filter(
                  (i) =>
                    (selectedBook === 'Tümü' || i.book === selectedBook) &&
                    (!masteryMap[i.id] || masteryMap[i.id].level < 3)
                ).length}
                )
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 main-bottom-space">
        {activePhase === 'learn' && (
          <LearnPhase
            items={filteredItems}
            masteryMap={masteryMap}
            learnSubMode={learnSubMode}
            setLearnSubMode={setLearnSubMode}
            onSetManualMastery={setManualMastery}
            onStartPractice={() => handlePhaseChange('practice')}
          />
        )}

        {activePhase === 'audio' && (
          <AudioListenPhase
            items={filteredItems}
            selectedBook={selectedBook}
          />
        )}

        {activePhase === 'practice' && (
          <PracticePhase
            items={practicePool}
            allItems={FIHRIST_DATA}
            selectedBook={selectedBook}
            practiceSubMode={practiceSubMode}
            setPracticeSubMode={setPracticeSubMode}
            masteryMap={masteryMap}
            stats={stats}
            onRecordProgress={recordItemProgress}
          />
        )}

        {activePhase === 'stats' && (
          <StatsPhase
            items={FIHRIST_DATA}
            masteryMap={masteryMap}
            stats={stats}
            user={user}
            syncStatus={syncStatus}
            isStandalone={isStandalone}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
            onResetAll={handleResetAll}
            onSelectBookAndLearn={(book) => {
              setSelectedBook(book);
              handlePhaseChange('learn');
            }}
          />
        )}
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#f5efe6]/95 backdrop-blur-lg border-t border-stone-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] safe-bottom-nav">
        <div className="grid grid-cols-4 gap-1 px-1.5 pt-1.5">
          <button
            onClick={() => handlePhaseChange('learn')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              activePhase === 'learn'
                ? 'bg-rose-900/10 text-rose-950 font-bold'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <Icon
              name="book-open"
              className={`w-5 h-5 mb-0.5 ${activePhase === 'learn' ? 'text-rose-800' : 'text-stone-500'}`}
            />
            <span className="text-[11px] leading-tight">Fihrist</span>
          </button>

          <button
            onClick={() => handlePhaseChange('audio')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              activePhase === 'audio'
                ? 'bg-sky-900/10 text-sky-950 font-bold'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <Icon
              name="headphones"
              className={`w-5 h-5 mb-0.5 ${activePhase === 'audio' ? 'text-sky-800' : 'text-stone-500'}`}
            />
            <span className="text-[11px] leading-tight">Sesli Dinle</span>
          </button>

          <button
            onClick={() => handlePhaseChange('practice')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              activePhase === 'practice'
                ? 'bg-emerald-900/10 text-emerald-950 font-bold'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <Icon
              name="brain"
              className={`w-5 h-5 mb-0.5 ${activePhase === 'practice' ? 'text-emerald-800' : 'text-stone-500'}`}
            />
            <span className="text-[11px] leading-tight">Alıştırma</span>
          </button>

          <button
            onClick={() => handlePhaseChange('stats')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              activePhase === 'stats'
                ? 'bg-amber-900/10 text-amber-950 font-bold'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <Icon
              name="bar-chart-3"
              className={`w-5 h-5 mb-0.5 ${activePhase === 'stats' ? 'text-amber-700' : 'text-stone-500'}`}
            />
            <span className="text-[11px] leading-tight">%{overallProgress.percent}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);