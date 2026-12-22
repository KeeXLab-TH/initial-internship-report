import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDNFovxn9jb8lc0vubTvK36kJ5CpMxZxv0',
  authDomain: 'initial-internship-report.firebaseapp.com',
  projectId: 'initial-internship-report',
  storageBucket: 'initial-internship-report.firebasestorage.app',
  messagingSenderId: '4373871943',
  appId: '1:4373871943:web:1e208f5128d84304dc6062',
  measurementId: 'G-7Q8GWZQEGT',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

isSupported().then((supported) => {
  if (supported) {
    getAnalytics(app);
  }
});
