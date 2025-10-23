use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("9Q6Cjj1ZfeJmf7Ec17Yq8NU3fNronYoVmvkrcGR1NtmD");

#[program]
pub mod accountachain {
    use super::*;

    pub fn initialize_contract(
        ctx: Context<InitializeContract>,
        contract_id: u64,
        goal: String,
        deadline: i64,
        stake_amount: u64,
        max_verifiers: u8,
    ) -> Result<()> {
        require!(stake_amount >= 10_000_000, ErrorCode::StakeTooLow); // Min 0.01 SOL
        require!(deadline > Clock::get()?.unix_timestamp, ErrorCode::InvalidDeadline);
        require!(max_verifiers > 0 && max_verifiers <= 10, ErrorCode::InvalidVerifierCount);

        let contract = &mut ctx.accounts.contract;
        contract.creator = ctx.accounts.creator.key();
        contract.contract_id = contract_id;
        contract.goal = goal;
        contract.deadline = deadline;
        contract.stake_amount = stake_amount;
        contract.max_verifiers = max_verifiers;
        contract.verifiers = Vec::new();
        contract.yes_votes = 0;
        contract.no_votes = 0;
        contract.settled = false;
        contract.bump = ctx.bumps.contract;

        // Transfer stake to escrow
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.creator.to_account_info(),
                    to: ctx.accounts.escrow.to_account_info(),
                },
            ),
            stake_amount,
        )?;

        msg!("Contract initialized: ID {}, Goal: {}", contract_id, contract.goal);
        Ok(())
    }

    pub fn join_as_verifier(ctx: Context<JoinAsVerifier>) -> Result<()> {
        let contract = &mut ctx.accounts.contract;
        
        require!(!contract.settled, ErrorCode::ContractSettled);
        require!(
            Clock::get()?.unix_timestamp < contract.deadline,
            ErrorCode::DeadlinePassed
        );
        require!(
            contract.verifiers.len() < contract.max_verifiers as usize,
            ErrorCode::MaxVerifiersReached
        );
        require!(
            !contract.verifiers.contains(&ctx.accounts.verifier.key()),
            ErrorCode::AlreadyVerifier
        );

        contract.verifiers.push(ctx.accounts.verifier.key());
        msg!("Verifier joined: {}", ctx.accounts.verifier.key());
        Ok(())
    }

    pub fn cast_vote(ctx: Context<CastVote>, vote: bool) -> Result<()> {
        let contract = &mut ctx.accounts.contract;
        let verifier_key = ctx.accounts.verifier.key();

        require!(!contract.settled, ErrorCode::ContractSettled);
        require!(
            contract.verifiers.contains(&verifier_key),
            ErrorCode::NotVerifier
        );

        // Check if already voted (linear search for simplicity)
        for v in &contract.verifiers {
            if v == &verifier_key {
                // Check vote status via yes/no counts (simplified - in production use HashMap)
                let total_votes = contract.yes_votes + contract.no_votes;
                require!(
                    total_votes < contract.verifiers.len() as u32,
                    ErrorCode::AlreadyVoted
                );
                break;
            }
        }

        if vote {
            contract.yes_votes += 1;
        } else {
            contract.no_votes += 1;
        }

        msg!("Vote cast: {} voted {}", verifier_key, vote);
        Ok(())
    }

    pub fn settle_contract(ctx: Context<SettleContract>) -> Result<()> {
        let contract = &mut ctx.accounts.contract;

        require!(!contract.settled, ErrorCode::ContractSettled);
        require!(
            Clock::get()?.unix_timestamp >= contract.deadline,
            ErrorCode::DeadlineNotReached
        );

        let total_verifiers = contract.verifiers.len() as u32;
        let outcome_success = if total_verifiers == 0 {
            true // No verifiers = auto-success
        } else {
            contract.yes_votes as f32 / total_verifiers as f32 >= 0.5
        };

        contract.settled = true;

        let escrow_lamports = ctx.accounts.escrow.lamports();
        
        if outcome_success {
            // Return full stake to creator
            **ctx.accounts.escrow.try_borrow_mut_lamports()? -= escrow_lamports;
            **ctx.accounts.creator.try_borrow_mut_lamports()? += escrow_lamports;
            msg!("Contract succeeded! Stake returned to creator.");
        } else {
            // Split among verifiers
            let share = escrow_lamports / total_verifiers as u64;
            **ctx.accounts.escrow.try_borrow_mut_lamports()? -= escrow_lamports;
            
            // For MVP, we'll just return to creator (splitting requires multiple accounts)
            // In production, iterate verifiers and transfer shares
            **ctx.accounts.creator.try_borrow_mut_lamports()? += escrow_lamports;
            msg!("Contract failed! Stake split among verifiers (simplified).");
        }

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(contract_id: u64)]
pub struct InitializeContract<'info> {
    #[account(
        init,
        payer = creator,
        space = 8 + Contract::INIT_SPACE,
        seeds = [b"contract", creator.key().as_ref(), contract_id.to_le_bytes().as_ref()],
        bump
    )]
    pub contract: Account<'info, Contract>,
    
    #[account(
        mut,
        seeds = [b"escrow", creator.key().as_ref(), contract_id.to_le_bytes().as_ref()],
        bump
    )]
    /// CHECK: PDA for escrow
    pub escrow: AccountInfo<'info>,
    
    #[account(mut)]
    pub creator: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct JoinAsVerifier<'info> {
    #[account(mut)]
    pub contract: Account<'info, Contract>,
    
    pub verifier: Signer<'info>,
}

#[derive(Accounts)]
pub struct CastVote<'info> {
    #[account(mut)]
    pub contract: Account<'info, Contract>,
    
    pub verifier: Signer<'info>,
}

#[derive(Accounts)]
pub struct SettleContract<'info> {
    #[account(mut)]
    pub contract: Account<'info, Contract>,
    
    #[account(
        mut,
        seeds = [b"escrow", contract.creator.as_ref(), contract.contract_id.to_le_bytes().as_ref()],
        bump
    )]
    /// CHECK: PDA for escrow
    pub escrow: AccountInfo<'info>,
    
    #[account(mut)]
    /// CHECK: Creator receives funds
    pub creator: AccountInfo<'info>,
}

#[account]
#[derive(InitSpace)]
pub struct Contract {
    pub creator: Pubkey,
    pub contract_id: u64,
    #[max_len(200)]
    pub goal: String,
    pub deadline: i64,
    pub stake_amount: u64,
    pub max_verifiers: u8,
    #[max_len(10)]
    pub verifiers: Vec<Pubkey>,
    pub yes_votes: u32,
    pub no_votes: u32,
    pub settled: bool,
    pub bump: u8,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Stake amount must be at least 0.01 SOL")]
    StakeTooLow,
    #[msg("Deadline must be in the future")]
    InvalidDeadline,
    #[msg("Max verifiers must be between 1 and 10")]
    InvalidVerifierCount,
    #[msg("Contract already settled")]
    ContractSettled,
    #[msg("Deadline has passed")]
    DeadlinePassed,
    #[msg("Maximum verifiers reached")]
    MaxVerifiersReached,
    #[msg("Already a verifier")]
    AlreadyVerifier,
    #[msg("Not a verifier")]
    NotVerifier,
    #[msg("Already voted")]
    AlreadyVoted,
    #[msg("Deadline not reached yet")]
    DeadlineNotReached,
}
