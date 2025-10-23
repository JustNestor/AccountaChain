import { create } from 'zustand';
import { PublicKey } from '@solana/web3.js';

interface WalletStore {
  connected: boolean;
  publicKey: PublicKey | null;
  setConnected: (connected: boolean) => void;
  setPublicKey: (publicKey: PublicKey | null) => void;
}

export const useWalletStore = create<WalletStore>((set) => ({
  connected: false,
  publicKey: null,
  setConnected: (connected) => set({ connected }),
  setPublicKey: (publicKey) => set({ publicKey }),
}));
