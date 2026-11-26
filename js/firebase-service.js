import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithCustomToken,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAQ3hw5-CHTa76yVJQyISRD29qufRsljmg",
  authDomain: "fihrist-abb04.firebaseapp.com",
  projectId: "fihrist-abb04",
  storageBucket: "fihrist-abb04.firebasestorage.app",
  messagingSenderId: "774310482773",
  appId: "1:774310482773:web:3a10cdd333a8aada9495dc"
};

const resolvedConfig =
  typeof __firebase_config !== "undefined" && __firebase_config
    ? JSON.parse(__firebase_config)
    : firebaseConfig;

const appId = typeof __app_id !== "undefined" ? __app_id : "risale-fihrist-akademi";

const isFirebaseConfigured =
  Boolean(resolvedConfig?.apiKey) &&
  !String(resolvedConfig.apiKey).startsWith("YOUR_") &&
  Boolean(resolvedConfig?.projectId) &&
  !String(resolvedConfig.projectId).startsWith("YOUR_");

let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  const app = initializeApp(resolvedConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
}

function getUserProgressDocRef(uid) {
  return doc(db, "artifacts", appId, "users", uid, "fihristProgress", "state");
}

window.FirebaseService = {
  isConfigured: isFirebaseConfigured,
  appId,
  initAuth: async () => {
    if (!isFirebaseConfigured || !auth) return;
    if (typeof __initial_auth_token !== "undefined" && __initial_auth_token) {
      await signInWithCustomToken(auth, __initial_auth_token);
    }
  },
  onAuthStateChanged: (callback) => {
    if (!isFirebaseConfigured || !auth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, callback);
  },
  loginEmail: (email, password) => signInWithEmailAndPassword(auth, email, password),
  registerEmail: (email, password) => createUserWithEmailAndPassword(auth, email, password),
  loginGoogle: () => signInWithPopup(auth, googleProvider),
  logout: () => signOut(auth),
  subscribeUserData: (uid, onData, onError) => {
    if (!isFirebaseConfigured || !db || !uid) return () => {};
    const ref = getUserProgressDocRef(uid);
    return onSnapshot(
      ref,
      (snap) => {
        onData(snap.exists() ? snap.data() : null);
      },
      (err) => {
        console.error("Firestore dinleme hatası:", err);
        if (onError) onError(err);
      }
    );
  },
  loadUserDataOnce: async (uid) => {
    if (!isFirebaseConfigured || !db || !uid) return null;
    const ref = getUserProgressDocRef(uid);
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  },
  saveUserData: async (uid, payload) => {
    if (!isFirebaseConfigured || !db || !uid) return;
    const ref = getUserProgressDocRef(uid);
    await setDoc(
      ref,
      {
        masteryMap: payload.masteryMap || {},
        stats: payload.stats || {},
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }
};

window.dispatchEvent(new Event("firebase-service-ready"));