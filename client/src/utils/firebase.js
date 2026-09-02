import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
   authDomain: "prepnexa-ai-bc7fa.firebaseapp.com",
  projectId: "prepnexa-ai-bc7fa",
  storageBucket: "prepnexa-ai-bc7fa.firebasestorage.app",
  messagingSenderId: "306586138956",
  appId: "1:306586138956:web:11864e9af9b116cbb0f7e9"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider()

export{auth, provider}



