import { useMemo, useState } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { clusterApiUrl } from '@solana/web3.js';
import { WalletButton } from './components/WalletButton';
import { CreateContract } from './components/CreateContract';
import { MyContracts } from './components/MyContracts';
import { VerifierDashboard } from './components/VerifierDashboard';
import { Target } from 'lucide-react';

import '@solana/wallet-adapter-react-ui/styles.css';

type Tab = 'create' | 'my-contracts' | 'verifier';

function App() {
  const network = WalletAdapterNetwork.Devnet;
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);
  const wallets = useMemo(() => [], [network]);
  const [activeTab, setActiveTab] = useState<Tab>('create');

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
              <div className="container mx-auto px-4 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                      <Target className="text-white" size={24} />
                    </div>
                    <div>
                      <h1 className="text-xl font-bold">AccountaChain</h1>
                      <p className="text-xs text-muted-foreground">Trustless Accountability on Solana</p>
                    </div>
                  </div>
                  <WalletButton />
                </div>
              </div>
            </header>

            {/* Navigation */}
            <nav className="border-b border-border bg-card/30">
              <div className="container mx-auto px-4">
                <div className="flex gap-1">
                  <button
                    onClick={() => setActiveTab('create')}
                    className={`px-6 py-3 font-medium transition-colors ${
                      activeTab === 'create'
                        ? 'text-purple-600 border-b-2 border-purple-600'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Create Contract
                  </button>
                  <button
                    onClick={() => setActiveTab('my-contracts')}
                    className={`px-6 py-3 font-medium transition-colors ${
                      activeTab === 'my-contracts'
                        ? 'text-purple-600 border-b-2 border-purple-600'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    My Contracts
                  </button>
                  <button
                    onClick={() => setActiveTab('verifier')}
                    className={`px-6 py-3 font-medium transition-colors ${
                      activeTab === 'verifier'
                        ? 'text-purple-600 border-b-2 border-purple-600'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Verifier Dashboard
                  </button>
                </div>
              </div>
            </nav>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8">
              {activeTab === 'create' && (
                <CreateContract onSuccess={() => setActiveTab('my-contracts')} />
              )}
              {activeTab === 'my-contracts' && <MyContracts />}
              {activeTab === 'verifier' && <VerifierDashboard />}
            </main>

            {/* Footer */}
            <footer className="border-t border-border mt-16 py-6">
              <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
                <p>© 2025. Made using <span className="text-purple-600 font-medium">AImpact</span></p>
              </div>
            </footer>
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export default App;
