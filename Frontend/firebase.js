// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,   
  authDomain: "bingo-food-delivery-86bd1.firebaseapp.com",
  projectId: "bingo-food-delivery-86bd1",
  storageBucket: "bingo-food-delivery-86bd1.firebasestorage.app",
  messagingSenderId: "91574794594",
  appId: "1:91574794594:web:00c9cd08bef35526af143b",
  measurementId: "G-GG96DVBEMG"
};

// Initialize Firebase
const auth = firebaseConfig.apiKey ? getAuth(initializeApp(firebaseConfig)) : null
// const analytics = getAnalytics(app);

export {auth}