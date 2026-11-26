const { useState } = React;

window.AuthScreen = function AuthScreen({ isOpen, onClose, user, onLogout, onSuccess, allowDismiss }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const service = window.FirebaseService;
  const isConfigured = Boolean(service?.isConfigured);

  const mapAuthError = (err) => {
    const code = err?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'E-posta adresi veya şifre hatalı.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'Bu e-posta adresi zaten kayıtlı.';
    }
    if (code === 'auth/weak-password') {
      return 'Şifre en az 6 karakter olmalıdır.';
    }
    if (code === 'auth/invalid-email') {
      return 'Geçerli bir e-posta adresi girin.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google giriş penceresi kapatıldı.';
    }
    return err?.message || 'Kimlik doğrulama işlemi tamamlanamadı.';
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!isConfigured) {
      setErrorMsg('Firebase yapılandırması eksik.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      if (mode === 'login') {
        await service.loginEmail(email.trim(), password);
        onSuccess('Firebase hesabınıza giriş yapıldı.');
      } else {
        await service.registerEmail(email.trim(), password);
        onSuccess('Yeni hesap oluşturuldu ve oturum açıldı.');
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isConfigured) {
      setErrorMsg('Firebase yapılandırması eksik.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      await service.loginGoogle();
      onSuccess('Google hesabınızla giriş yapıldı.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={() => allowDismiss && onClose()}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in ${
        allowDismiss ? 'bg-stone-950/65 backdrop-blur-sm' : 'bg-[#faf7f2]'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="p-6 bg-gradient-to-br from-rose-950 via-stone-900 to-amber-950 text-amber-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/30 text-amber-300 flex items-center justify-center shadow-inner">
              <Icon name="shield-check" className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg text-white">
                {user ? 'Firebase Hesap Yönetimi' : 'Risale-i Nur Fihrist Akademisi'}
              </h2>
              <p className="text-xs text-amber-200/80">
                {user ? 'Cloud Firestore Bulut Senkronizasyonu' : 'Devam etmek için hesabınıza giriş yapın'}
              </p>
            </div>
          </div>
          {allowDismiss && (
            <button
              onClick={onClose}
              aria-label="Kapat"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-100 transition-colors"
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6 space-y-5">
          {!user && (
            <div className="p-3 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-xs text-amber-950 flex items-center gap-2.5">
              <Icon name="cloud" className="w-4 h-4 text-amber-800 shrink-0" />
              <span>Ezber ilerlemeniz ve test kayıtlarınız hesabınıza özel olarak bulutta korunur.</span>
            </div>
          )}

          {user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-200/70 text-emerald-950">
                    Doğrulanmış Hesap
                  </span>
                  <Icon name="cloud-check" className="w-5 h-5 text-emerald-700" />
                </div>
                <p className="font-bold text-stone-900 text-base">
                  {user.email || 'Kayıtlı Kullanıcı'}
                </p>
                <div className="pt-1 border-t border-emerald-200/70">
                  <p className="text-[11px] text-stone-500">Kullanıcı Kimliği (UID):</p>
                  <p className="text-xs font-mono text-stone-700 break-all select-all">{user.uid}</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-sm font-semibold"
                >
                  Uygulamaya Dön
                </button>
                <button
                  onClick={onLogout}
                  className="px-4 py-2.5 rounded-xl bg-rose-800 hover:bg-rose-900 text-white text-sm font-semibold flex items-center gap-1.5"
                >
                  <Icon name="log-out" className="w-4 h-4" />
                  <span>Çıkış Yap</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex bg-stone-100 p-1 rounded-xl border border-stone-200">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setErrorMsg(''); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                    mode === 'login' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setErrorMsg(''); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                    mode === 'register' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Yeni Kayıt Oluştur
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">E-posta Adresi</label>
                  <div className="relative">
                    <Icon name="mail" className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ornek@eposta.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Şifre</label>
                  <div className="relative">
                    <Icon name="lock" className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="En az 6 karakter"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2">
                    <Icon name="alert-circle" className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-amber-50 text-sm font-semibold shadow-sm transition-all"
                >
                  {loading ? 'Bağlanılıyor...' : mode === 'login' ? 'E-posta ile Giriş Yap' : 'Hesabı Oluştur ve Başla'}
                </button>
              </form>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-stone-200" />
                <span className="shrink mx-3 text-[11px] font-bold uppercase text-stone-400">veya</span>
                <div className="flex-grow border-t border-stone-200" />
              </div>

              <div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Icon name="globe" className="w-4 h-4 text-rose-800" />
                  <span>Google Hesabı ile Giriş</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

window.InstallGuideModal = function InstallGuideModal({ isOpen, onClose, deferredPrompt, onTriggerInstall }) {
  const [activeTab, setActiveTab] = useState(() => {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) ? 'ios' : 'android';
  });

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-stone-200 shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="p-5 bg-[#f5efe6] border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-900 to-amber-900 text-amber-50 flex items-center justify-center shadow-sm">
              <Icon name="smartphone" className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-stone-900 text-base">
                Telefon Ana Ekranına Ekle
              </h3>
              <p className="text-xs text-stone-500">Tam ekran web uygulaması olarak kullanın</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-xl bg-white/80 hover:bg-white text-stone-600 border border-stone-200"
          >
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {deferredPrompt && (
            <button
              onClick={onTriggerInstall}
              className="w-full py-3 px-4 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <Icon name="download" className="w-4 h-4" />
              <span>Uygulamayı Cihaza Yükle</span>
            </button>
          )}

          <div className="flex bg-stone-100 p-1 rounded-xl border border-stone-200">
            <button
              onClick={() => setActiveTab('ios')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'ios'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              iPhone / iPad (Safari)
            </button>
            <button
              onClick={() => setActiveTab('android')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'android'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Android (Chrome)
            </button>
          </div>

          {activeTab === 'ios' ? (
            <ol className="space-y-3 text-sm text-stone-700">
              <li className="flex items-start gap-3 p-3 rounded-xl bg-[#faf7f2] border border-stone-200/80">
                <span className="w-6 h-6 rounded-full bg-rose-900 text-amber-50 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  Bu sayfayı <strong>Safari</strong> tarayıcısında açın ve araç çubuğundaki{' '}
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-stone-300 text-xs font-semibold">
                    <Icon name="share" className="w-3.5 h-3.5 text-sky-600" /> Paylaş
                  </span>{' '}
                  simgesine dokunun.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-xl bg-[#faf7f2] border border-stone-200/80">
                <span className="w-6 h-6 rounded-full bg-rose-900 text-amber-50 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  Açılan menüden{' '}
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-stone-300 text-xs font-semibold">
                    <Icon name="plus-square" className="w-3.5 h-3.5 text-stone-700" /> Ana Ekrana Ekle
                  </span>{' '}
                  seçeneğine dokunun ve <strong>Ekle</strong> deyin.
                </div>
              </li>
            </ol>
          ) : (
            <ol className="space-y-3 text-sm text-stone-700">
              <li className="flex items-start gap-3 p-3 rounded-xl bg-[#faf7f2] border border-stone-200/80">
                <span className="w-6 h-6 rounded-full bg-emerald-900 text-amber-50 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  Sayfayı <strong>Google Chrome</strong> ile açın ve sağ üst köşedeki{' '}
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-stone-300 text-xs font-semibold">
                    <Icon name="more-vertical" className="w-3.5 h-3.5 text-stone-700" /> Üç Nokta
                  </span>{' '}
                  menüsüne dokunun.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-xl bg-[#faf7f2] border border-stone-200/80">
                <span className="w-6 h-6 rounded-full bg-emerald-900 text-amber-50 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <strong>Ana ekrana ekle</strong> veya <strong>Uygulamayı yükle</strong> seçeneğini onaylayın.
                </div>
              </li>
            </ol>
          )}

          <div className="pt-1 pb-2 sm:pb-0">
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-stone-900 text-amber-50 text-sm font-semibold hover:bg-stone-800 transition-colors"
            >
              Anladım
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};