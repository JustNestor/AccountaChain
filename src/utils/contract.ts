import { AnchorProvider, Program, BN } from '@coral-xyz/anchor';
import { AnchorWallet } from '@solana/wallet-adapter-react';
import { Connection, PublicKey, SystemProgram } from '@solana/web3.js';
import idl from '../../contract-idl.json';

const PROGRAM_ID = new PublicKey(idl.address);
const DEVNET_RPC = 'https://api.devnet.solana.com';
const connection = new Connection(DEVNET_RPC, 'confirmed');

function getProvider(wallet: AnchorWallet) {
  return new AnchorProvider(connection, wallet, { commitment: 'confirmed' });
}

function getProgram(wallet: AnchorWallet) {
  const provider = getProvider(wallet);
  return new Program(idl as any, provider);
}

function getContractPDA(creator: PublicKey, contractId: number) {
  const [pda] = PublicKey.findProgramAddressSync(
    [
      Buffer.from('contract'),
      creator.toBuffer(),
      new BN(contractId).toArrayLike(Buffer, 'le', 8)
    ],
    PROGRAM_ID
  );
  return pda;
}

function getEscrowPDA(creator: PublicKey, contractId: number) {
  const [pda] = PublicKey.findProgramAddressSync(
    [
      Buffer.from('escrow'),
      creator.toBuffer(),
      new BN(contractId).toArrayLike(Buffer, 'le', 8)
    ],
    PROGRAM_ID
  );
  return pda;
}

export async function createContract(
  wallet: AnchorWallet,
  contractId: number,
  goal: string,
  deadline: number,
  stakeAmount: number,
  maxVerifiers: number
) {
  const program = getProgram(wallet);
  const contractPDA = getContractPDA(wallet.publicKey, contractId);
  const escrowPDA = getEscrowPDA(wallet.publicKey, contractId);

  await program.methods
    .initializeContract(
      new BN(contractId),
      goal,
      new BN(deadline),
      new BN(stakeAmount),
      maxVerifiers
    )
    .accounts({
      contract: contractPDA,
      escrow: escrowPDA,
      creator: wallet.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return contractId;
}

export async function joinAsVerifier(wallet: AnchorWallet, creator: PublicKey, contractId: number) {
  const program = getProgram(wallet);
  const contractPDA = getContractPDA(creator, contractId);

  await program.methods
    .joinAsVerifier()
    .accounts({
      contract: contractPDA,
      verifier: wallet.publicKey,
    })
    .rpc();
}

export async function getMyContracts(wallet: AnchorWallet) {
  const program = getProgram(wallet);
  
  try {
    const accounts = await program.account.contract.all([
      {
        memcmp: {
          offset: 8,
          bytes: wallet.publicKey.toBase58(),
        },
      },
    ]);

    return accounts.map((account: any) => ({
      contractId: account.account.contractId.toString(),
      goal: account.account.goal,
      deadline: account.account.deadline.toNumber(),
      stakeAmount: account.account.stakeAmount.toNumber(),
      yesVotes: account.account.yesVotes,
      noVotes: account.account.noVotes,
      totalVerifiers: account.account.verifiers.length,
      settled: account.account.settled,
    }));
  } catch (error) {
    console.error('Error fetching contracts:', error);
    return [];
  }
}

export async function getVerifierContracts(wallet: AnchorWallet) {
  const program = getProgram(wallet);
  
  try {
    const allAccounts = await program.account.contract.all();
    
    const verifierContracts = allAccounts.filter((account: any) => 
      account.account.verifiers.some((v: PublicKey) => v.equals(wallet.publicKey))
    );

    return verifierContracts.map((account: any) => {
      const hasVoted = account.account.yesVotes + account.account.noVotes > 0;
      
      return {
        contractId: account.account.contractId.toString(),
        creator: account.account.creator.toBase58(),
        goal: account.account.goal,
        deadline: account.account.deadline.toNumber(),
        yesVotes: account.account.yesVotes,
        noVotes: account.account.noVotes,
        totalVerifiers: account.account.verifiers.length,
        settled: account.account.settled,
        hasVoted,
      };
    });
  } catch (error) {
    console.error('Error fetching verifier contracts:', error);
    return [];
  }
}

export async function getContractByCreatorAndId(creator: PublicKey, contractId: number) {
  const program = getProgram(
    // Create a minimal wallet object for read-only operations
    { publicKey: creator, signTransaction: async () => { throw new Error('Not implemented'); }, signAllTransactions: async () => { throw new Error('Not implemented'); } } as AnchorWallet
  );
  
  const contractPDA = getContractPDA(creator, contractId);
  
  try {
    const account = await program.account.contract.fetch(contractPDA);
    return {
      contractId: (account as any).contractId.toString(),
      creator: (account as any).creator.toBase58(),
      goal: (account as any).goal,
      deadline: (account as any).deadline.toNumber(),
      stakeAmount: (account as any).stakeAmount.toNumber(),
      yesVotes: (account as any).yesVotes,
      noVotes: (account as any).noVotes,
      totalVerifiers: (account as any).verifiers.length,
      maxVerifiers: (account as any).maxVerifiers,
      settled: (account as any).settled,
    };
  } catch (error) {
    console.error('Error fetching contract:', error);
    return null;
  }
}

export async function castVote(wallet: AnchorWallet, creator: PublicKey, contractId: number, vote: boolean) {
  const program = getProgram(wallet);
  const contractPDA = getContractPDA(creator, contractId);

  await program.methods
    .castVote(vote)
    .accounts({
      contract: contractPDA,
      verifier: wallet.publicKey,
    })
    .rpc();
}

export async function settleContract(wallet: AnchorWallet, contractId: number) {
  const program = getProgram(wallet);
  const contractPDA = getContractPDA(wallet.publicKey, contractId);
  const escrowPDA = getEscrowPDA(wallet.publicKey, contractId);

  await program.methods
    .settleContract()
    .accounts({
      contract: contractPDA,
      escrow: escrowPDA,
      creator: wallet.publicKey,
    })
    .rpc();
}
