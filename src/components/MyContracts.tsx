import { useEffect, useState } from 'react';
import { useAnchorWallet } from '@solana/wallet-adapter-react';
import { Clock, CheckCircle, XCircle } from 'lucide-react';
import { getMyContracts, settleContract } from '../utils/contract';

interface ContractData {
  contractId: string;
  goal: string;
  deadline: number;
  stakeAmount: number;
  yesVotes: number;
  noVotes: number;
  totalVerifiers: number;
  settled: boolean;
}

export function MyContracts() {
  const wallet = useAnchorWallet();
  const [contracts, setContracts] = useState<ContractData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (wallet) {
      loadContracts();
    }
  }, [wallet]);

  const loadContracts = async () => {
    if (!wallet) return;
    setLoading(true);
    try {
      const data = await getMyContracts(wallet);
      setContracts(data);
    } catch (error) {
      console.error('Error loading contracts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSettle = async (contractId: string) => {
    if (!wallet) return;
    try {
      await settleContract(wallet, parseInt(contractId));
      await loadContracts();
    } catch (error) {
      console.error('Error settling contract:', error);
      alert('Failed to settle contract');
    }
  };

  const getTimeRemaining = (deadline: number) => {
    const now = Math.floor(Date.now() / 1000);
    const diff = deadline - now;
    if (diff <= 0) return 'Expired';
    
    const days = Math.floor(diff / 86400);
    const hours = Math.floor((diff % 86400) / 3600);
    return `${days}d ${hours}h`;
  };

  if (loading) {
    return <div className="text-center py-8">Loading contracts...</div>;
  }

  if (contracts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No contracts created yet</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h2 className="text-2xl font-bold mb-6">My Contracts</h2>
      {contracts.map((contract) => {
        const isExpired = contract.deadline < Math.floor(Date.now() / 1000);
        const successRate = contract.totalVerifiers > 0 
          ? (contract.yesVotes / contract.totalVerifiers) * 100 
          : 0;

        return (
          <div key={contract.contractId} className="bg-card p-6 rounded-xl border border-border">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2">{contract.goal}</h3>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock size={16} />
                    {getTimeRemaining(contract.deadline)}
                  </span>
                  <span>{contract.stakeAmount / 1e9} SOL</span>
                </div>
              </div>
              {contract.settled && (
                <span className="px-3 py-1 bg-green-500/20 text-green-600 rounded-full text-sm">
                  Settled
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{contract.yesVotes}</div>
                <div className="text-xs text-muted-foreground">Yes Votes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{contract.noVotes}</div>
                <div className="text-xs text-muted-foreground">No Votes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{contract.totalVerifiers}</div>
                <div className="text-xs text-muted-foreground">Verifiers</div>
              </div>
            </div>

            {isExpired && !contract.settled && (
              <button
                onClick={() => handleSettle(contract.contractId)}
                className="w-full py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                Settle Contract
              </button>
            )}

            {contract.settled && (
              <div className="flex items-center justify-center gap-2 text-sm">
                {successRate >= 50 ? (
                  <>
                    <CheckCircle className="text-green-600" size={20} />
                    <span className="text-green-600">Goal achieved! Stake returned</span>
                  </>
                ) : (
                  <>
                    <XCircle className="text-red-600" size={20} />
                    <span className="text-red-600">Goal not achieved. Stake distributed</span>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
