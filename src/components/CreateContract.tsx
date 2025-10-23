import { useState } from 'react';
import { useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check } from 'lucide-react';
import { createContract } from '../utils/contract';

export function CreateContract({ onSuccess }: { onSuccess: () => void }) {
  const wallet = useAnchorWallet();
  const [goal, setGoal] = useState('');
  const [stakeAmount, setStakeAmount] = useState('0.01');
  const [deadline, setDeadline] = useState('');
  const [maxVerifiers, setMaxVerifiers] = useState('3');
  const [loading, setLoading] = useState(false);
  const [contractLink, setContractLink] = useState('');
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet) return;

    setLoading(true);
    try {
      const contractId = Date.now();
      const deadlineTimestamp = Math.floor(new Date(deadline).getTime() / 1000);
      const stakeInLamports = parseFloat(stakeAmount) * 1e9;

      await createContract(
        wallet,
        contractId,
        goal,
        deadlineTimestamp,
        stakeInLamports,
        parseInt(maxVerifiers)
      );

      const link = `${window.location.origin}/join/${wallet.publicKey.toBase58()}/${contractId}`;
      setContractLink(link);
      
      setTimeout(() => {
        onSuccess();
      }, 3000);
    } catch (error) {
      console.error('Error creating contract:', error);
      alert('Failed to create contract. Please check your wallet balance and try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(contractLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (contractLink) {
    return (
      <div className="max-w-md mx-auto bg-card p-6 rounded-xl border border-border">
        <h2 className="text-2xl font-bold mb-4 text-center">Contract Created! 🎉</h2>
        <div className="bg-white p-4 rounded-lg mb-4 flex justify-center">
          <QRCodeSVG value={contractLink} size={200} />
        </div>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={contractLink}
            readOnly
            className="flex-1 px-3 py-2 bg-muted rounded-lg text-sm"
          />
          <button
            onClick={copyLink}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
        <p className="text-sm text-muted-foreground text-center">
          Share this link or QR code with verifiers
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-card p-6 rounded-xl border border-border">
      <h2 className="text-2xl font-bold mb-6">Create Accountability Contract</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Goal Description</label>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g., Run 5km daily for a week"
            className="w-full px-3 py-2 bg-muted rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-purple-600"
            rows={3}
            required
            maxLength={200}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Stake Amount (SOL)</label>
          <input
            type="number"
            value={stakeAmount}
            onChange={(e) => setStakeAmount(e.target.value)}
            min="0.01"
            step="0.01"
            className="w-full px-3 py-2 bg-muted rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-purple-600"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Deadline</label>
          <input
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full px-3 py-2 bg-muted rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-purple-600"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Max Verifiers (1-10)</label>
          <input
            type="number"
            value={maxVerifiers}
            onChange={(e) => setMaxVerifiers(e.target.value)}
            min="1"
            max="10"
            className="w-full px-3 py-2 bg-muted rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-purple-600"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading || !wallet}
          className="w-full py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Creating...' : 'Launch Contract'}
        </button>
      </form>
    </div>
  );
}
