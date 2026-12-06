// ferramentas do firebase
import { initializeApp } from 'firebase/app';
import { Platform } from 'react-native';
// @ts-ignore
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';

// chaves
const firebaseConfig = {
  apiKey: "AIzaSyCVIBH2WSrMRBZ96P0ZafvrJxAFMuYo6Ns",
  authDomain: "fir-imunidigital-v3-1c061.firebaseapp.com",
  projectId: "fir-imunidigital-v3-1c061",
  storageBucket: "fir-imunidigital-v3-1c061.firebasestorage.app",
  messagingSenderId: "329457616097",
  appId: "1:329457616097:web:5ca1b45eaa4fdc28f163a0",
  measurementId: "G-LPQTY78FQG"
};

// Inicializa o app uma ÚNICA vez
const app = initializeApp(firebaseConfig);

// autenticação e o banco de dados
export const auth =
  Platform.OS === 'web'
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      }); // login

export const db = getFirestore(app); // banco - calendário de vacinas