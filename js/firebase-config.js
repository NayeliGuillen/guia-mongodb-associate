/*
 * firebase-config.js — Firebase web app configuration (optional).
 * Leave it as null to keep progress only in this browser (localStorage).
 * To enable cloud sync, paste the config of your Firebase web app:
 *   Firebase console → Project settings → Your apps → Web app → SDK setup and configuration → Config.
 * These values identify the project; they are not secrets. Access is protected by the
 * Firestore security rules in firestore.rules and by Firebase Authentication.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};
  MDB.firebaseConfig = null;
  // Example:
  // MDB.firebaseConfig = {
  //   apiKey: '...',
  //   authDomain: 'your-project.firebaseapp.com',
  //   projectId: 'your-project',
  //   storageBucket: 'your-project.firebasestorage.app',
  //   messagingSenderId: '...',
  //   appId: '...',
  // };
})(typeof window !== 'undefined' ? window : globalThis);
