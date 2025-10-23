import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { Clock, Users } from 'lucide-react';
import { getContractByCreatorAndId, joinAsVerifier } from '../utils/contract';

export function JoinContract() {
  const { creator, contractId } = useParams<{ creator: string; contractId: string }>();
  const wallet = useAnchorWallet();
  const navigate = useNavigate();
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    loadContract();
  }, [creator, contractId]);

  const loadContract = async () => {
    if (!creator || !contractId) return;
    
    setLoading(true);
    try {
      const creatorPubkey = new PublicKey(creator);
      const data = await getContractByCreatorAndId(creatorPubkey, parseInt(contractId));
      setContract(data);
    } catch (error) {
      console.error('Error loading contract:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!wallet || !creator || !contractId) return;

    setJoining(true);
    try {
      const creatorPubkey = new PublicKey(creator);
      await joinAsVerifier(wallet, creatorPubkey, parseInt(contractId));
      alert('Successfully joined as verifier!');
      navigate('/verifier');
    } catch (error) {
      console.error('Error joining contract:', error);
      alert('Failed to join contract. You may already be a verifier or the contract is full.');
    } finally {
      setJoining(false);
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
    return (
      <div className="max-w-md mx-auto mt-12 text-center">
        <p className="text-muted-foreground">Loading contract...</p>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center">
        <p className="text-red-600">Contract not found</p>
      </div>
    );
  }

  const isFull = contract.totalVerifiers >= contract.maxVerifiers;
  const isExpired = contract.deadline < Math.floor(Date.now() / 1000);

  return (
    <div className="max-w-md mx-auto mt-12">
      <div className="bg-card p-6 rounded-xl border border-border">
        <h2 className="text-2xl font-bold mb-4">Join as Verifier</h2>
        
        <div className="space-y-4 mb-6">
          <div>
            <h3 className="font-semibold text-lg mb-2">Goal</h3>
            <p className="text-muted-foreground">{contract.goal}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Stake Amount</div>
              <div className="font-semibold">{contract.stakeAmount / 1e9} SOL</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-1">Time Remaining</div>
              <div className="font-semibold flex items-center gap-1">
                <Clock size={16} />
                {getTimeRemaining(contract.deadline)}
              </div>
            </div>
          </div>

          <div>
            <div className="text-sm text-muted-foreground mb-1">Verifiers</div>
            <div className="font-semibold flex items-center gap-1">
              <Users size={16} />
              {contract.totalVerifiers} / {contract.maxVerifiers}
            </div>
          </div>
        </div>

        {!wallet ? (
          <p className="text-center text-muted-foreground">
            Please connect your wallet to join
          </p>
        ) : isFull ? (
          <p className="text-center text-red-600">
            Maximum verifiers reached
          </p>
        ) : isExpired ? (
          <p className="text-center text-red-600">
            Contract deadline has passed
          </p>
        ) : (
          <button
            onClick={handleJoin}
            disabled={joining}
            className="w-full py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {joining ? 'Joining...' : 'Join as Verifier'}
          </button>
        )}
      </div>
    </div>
  );
}
