import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: 'AIzaSyB2EURtlg2w5IRG_sHNjvtJHaWzchl5Rt0',
  authDomain: 'aksara-osis.firebaseapp.com',
  databaseURL: 'https://aksara-osis-default-rtdb.firebaseio.com',
  projectId: 'aksara-osis',
  storageBucket: 'aksara-osis.firebasestorage.app',
  messagingSenderId: '980795409172',
  appId: '1:980795409172:web:affa8c45acfa79960e7801',
};

const app = getApps().some((a) => a.name === '[DEFAULT]') ? getApp() : initializeApp(firebaseConfig);
const adminApp = getApps().some((a) => a.name === 'aksara-admin-v1')
  ? getApp('aksara-admin-v1')
  : initializeApp(firebaseConfig, 'aksara-admin-v1');

export const rtdb = getDatabase(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const adminRtdb = getDatabase(adminApp);
export const adminAuth = getAuth(adminApp);
export default app;

