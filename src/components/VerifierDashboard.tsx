import { useEffect, useState } from 'react';
import { useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { getVerifierContracts, castVote } from '../utils/contract';
import { Clock, CheckCircle, XCircle } from 'lucide-react';

interface VerifierContract {
  contractId: string;
  creator: string;
  goal: string;
  deadline: number;
  yesVotes: number;
  noVotes: number;
  totalVerifiers: number;
  settled: boolean;
  hasVoted: boolean;
}

export function VerifierDashboard() {
  const wallet = useAnchorWallet();
  const [contracts, setContracts] = useState<VerifierContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [votingContractId, setVotingContractId] = useState<string | null>(null);

  useEffect(() => {
    if (wallet) {
      loadContracts();
    }
  }, [wallet]);

  const loadContracts = async () => {
    if (!wallet) return;
    
    setLoading(true);
    try {
      const data = await getVerifierContracts(wallet);
      setContracts(data);
    } catch (error) {
      console.error('Error loading verifier contracts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (creatorAddress: string, contractId: string, vote: boolean) => {
    if (!wallet) return;

    setVotingContractId(contractId);
    try {
      const creator = new PublicKey(creatorAddress);
      await castVote(wallet, creator, parseInt(contractId), vote);
      await loadContracts();
      alert(`Vote cast successfully: ${vote ? 'YES' : 'NO'}`);
    } catch (error) {
      console.error('Error casting vote:', error);
      alert('Failed to cast vote. Please try again.');
    } finally {
      setVotingContractId(null);
    }
  };

  if (!wallet) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Please connect your wallet to view verifier contracts</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Loading contracts...</p>
      </div>
    );
  }

  if (contracts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No contracts to verify yet</p>
        <p className="text-sm text-muted-foreground mt-2">
          Join a contract using a shared link to start verifying
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Verifier Dashboard</h2>
      <div className="space-y-4">
        {contracts.map((contract) => {
          const isExpired = Date.now() > contract.deadline * 1000;
          const isVoting = votingContractId === contract.contractId;

          return (
            <div
              key={contract.contractId}
              className="bg-card p-6 rounded-xl border border-border"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-2">{contract.goal}</h3>
                  <p className="text-sm text-muted-foreground mb-1">
                    Creator: {contract.creator.slice(0, 8)}...{contract.creator.slice(-8)}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock size={16} />
                    <span>
                      {isExpired
                        ? 'Expired'
                        : `Deadline: ${new Date(contract.deadline * 1000).toLocaleString()}`}
                    </span>
                  </div>
                </div>
                {contract.settled && (
                  <span className="px-3 py-1 bg-green-500/10 text-green-500 rounded-full text-sm font-medium">
                    Settled
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-muted/50 p-3 rounded-lg">
                  <div className="flex items-center gap-2 text-green-600 mb-1">
                    <CheckCircle size={16} />
                    <span className="text-sm font-medium">Yes Votes</span>
                  </div>
                  <p className="text-2xl font-bold">{contract.yesVotes}</p>
                </div>
                <div className="bg-muted/50 p-3 rounded-lg">
                  <div className="flex items-center gap-2 text-red-600 mb-1">
                    <XCircle size={16} />
                    <span className="text-sm font-medium">No Votes</span>
                  </div>
                  <p className="text-2xl font-bold">{contract.noVotes}</p>
                </div>
              </div>

              <div className="text-sm text-muted-foreground mb-4">
                Total Verifiers: {contract.totalVerifiers}
              </div>

              {!contract.settled && !contract.hasVoted && (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleVote(contract.creator, contract.contractId, true)}
                    disabled={isVoting}
                    className="flex-1 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isVoting ? 'Voting...' : 'Vote YES'}
                  </button>
                  <button
                    onClick={() => handleVote(contract.creator, contract.contractId, false)}
                    disabled={isVoting}
                    className="flex-1 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isVoting ? 'Voting...' : 'Vote NO'}
                  </button>
                </div>
              )}

              {contract.hasVoted && !contract.settled && (
                <div className="text-center py-2 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground">You have already voted on this contract</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
