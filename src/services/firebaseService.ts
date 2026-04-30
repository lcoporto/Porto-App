import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';

import firebaseConfig from '../../firebase-applet-config.json';

const app = firebaseConfig.apiKey ? initializeApp(firebaseConfig) : null;
export const db = (app && firebaseConfig.firestoreDatabaseId) ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : null;
export const auth = app ? getAuth(app) : null;

// Mock de verificação de estoque se o Firebase não estiver pronto
export async function verificarEstoqueInterno(pecaId: string, oemCodes: string[]): Promise<any> {
  if (!db) {
    console.log("Simulando verificação de estoque (Firebase indisponível)...");
    // Simulação aleatória para o demo
    const exists = Math.random() > 0.7;
    return exists ? { quantidade: Math.floor(Math.random() * 5) + 1, localizacao: "Corredor A-12" } : null;
  }

  try {
    const stockRef = collection(db, 'estoque');
    // Busca por códigos OEM
    const q = query(stockRef, where('pecaId', '==', pecaId));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      return snapshot.docs[0].data();
    }
    
    return null;
  } catch (error) {
    console.error("Erro ao verificar estoque no Firestore:", error);
    return null;
  }
}
