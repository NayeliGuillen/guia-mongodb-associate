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
  MDB.firebaseConfig = {
    apiKey: 'AIzaSyB0itKWgT8NYFElyKJdwd6RadV0fKGRmm0',
    authDomain: 'guia-mongo.firebaseapp.com',
    projectId: 'guia-mongo',
    storageBucket: 'guia-mongo.firebasestorage.app',
    messagingSenderId: '347934642390',
    appId: '1:347934642390:web:b553fdf63c372785d67977',
  };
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
