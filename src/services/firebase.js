const fallbackConfig = {
  apiKey: 'AIzaSyDOPEu_QB3uKOx4SdX48nx4yaeucQe27oI',
  authDomain: 'kitaedu-qrcode.firebaseapp.com',
  projectId: 'kitaedu-qrcode',
  storageBucket: 'kitaedu-qrcode.firebasestorage.app',
  messagingSenderId: '424161303322',
  appId: '1:424161303322:web:8f947ab6ce142074f96aa3',
  measurementId: 'G-YBHM5TC9C0',
};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || fallbackConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || fallbackConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || fallbackConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || fallbackConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || fallbackConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || fallbackConfig.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || fallbackConfig.measurementId,
};

let dbPromise = null;

export async function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const [{ initializeApp, getApps, getApp }, { getFirestore }] = await Promise.all([
        import('firebase/app'),
        import('firebase/firestore'),
      ]);
      const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
      return getFirestore(app);
    })();
  }
  return dbPromise;
}
