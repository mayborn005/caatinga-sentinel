#![no_std]

use soroban_sdk::{contract, contractevent, contractimpl, contracttype, Address, BytesN, Env, String};

const CONTRACT_VERSION: u32 = 2;

#[derive(Clone)]
#[contracttype]
pub struct Bounty {
    pub creator: Address,
    pub reward: i128,
    pub deadline: u64,
    pub worker: Option<Address>,
    pub proof: Option<String>,
    pub approved: bool,
}

#[derive(Clone)]
#[contracttype]
enum DataKey {
    Admin,
    NextId,
    Bounty(u64),
}

#[contractevent(topics = ["bounty_vault"])]
pub struct BountyEvent {
    #[topic]
    pub action: String,
    #[topic]
    pub bounty_id: u64,
}

#[contract]
pub struct BountyVault;

#[contractimpl]
impl BountyVault {
    pub fn __constructor(env: Env, admin: Address) {
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::NextId, &0u64);
    }

    pub fn version(_env: Env) -> u32 {
        CONTRACT_VERSION
    }

    pub fn upgrade(env: Env, new_wasm_hash: BytesN<32>) {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .expect("admin not initialized");
        admin.require_auth();
        env.deployer().update_current_contract_wasm(new_wasm_hash);
    }

    pub fn create_bounty(env: Env, creator: Address, reward: i128, deadline: u64) -> u64 {
        creator.require_auth();
        assert!(reward > 0, "reward must be positive");

        let id = env.storage().instance().get(&DataKey::NextId).unwrap_or(0u64);
        let bounty = Bounty {
            creator: creator.clone(),
            reward,
            deadline,
            worker: None,
            proof: None,
            approved: false,
        };
        env.storage().persistent().set(&DataKey::Bounty(id), &bounty);
        env.storage().instance().set(&DataKey::NextId, &(id + 1));
        BountyEvent { action: String::from_str(&env, "created"), bounty_id: id }.publish(&env);
        id
    }

    pub fn submit_work(env: Env, bounty_id: u64, worker: Address, proof: String) {
        worker.require_auth();
        let mut bounty: Bounty = env
            .storage()
            .persistent()
            .get(&DataKey::Bounty(bounty_id))
            .expect("bounty not found");
        assert!(bounty.worker.is_none(), "work already submitted");
        bounty.worker = Some(worker.clone());
        bounty.proof = Some(proof);
        env.storage().persistent().set(&DataKey::Bounty(bounty_id), &bounty);
        BountyEvent { action: String::from_str(&env, "submitted"), bounty_id }.publish(&env);
    }

    pub fn approve(env: Env, bounty_id: u64, reviewer: Address) {
        reviewer.require_auth();
        let mut bounty: Bounty = env
            .storage()
            .persistent()
            .get(&DataKey::Bounty(bounty_id))
            .expect("bounty not found");
        assert!(bounty.worker.is_some(), "work not submitted");
        assert!(!bounty.approved, "bounty already approved");
        bounty.approved = true;
        env.storage().persistent().set(&DataKey::Bounty(bounty_id), &bounty);
        BountyEvent { action: String::from_str(&env, "approved"), bounty_id }.publish(&env);
    }

    pub fn get_bounty(env: Env, bounty_id: u64) -> Bounty {
        env.storage()
            .persistent()
            .get(&DataKey::Bounty(bounty_id))
            .expect("bounty not found")
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, Env};

    #[test]
    fn lifecycle_emits_events_and_preserves_state() {
        let env = Env::default();
        let admin = Address::generate(&env);
        let creator = Address::generate(&env);
        let worker = Address::generate(&env);
        let contract_id = env.register(BountyVault, (admin.clone(),));
        let client = BountyVaultClient::new(&env, &contract_id);

        env.mock_all_auths();
        let id = client.create_bounty(&creator, &100, &999);
        client.submit_work(&id, &worker, &String::from_str(&env, "proof-hash"));
        client.approve(&id, &admin);

        let bounty = client.get_bounty(&id);
        assert_eq!(bounty.reward, 100);
        assert!(bounty.approved);
        assert_eq!(client.version(), CONTRACT_VERSION);
    }
}
