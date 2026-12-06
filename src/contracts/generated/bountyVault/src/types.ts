

    /**
 * Struct: Bounty
 */
export interface Bounty {
  approved: boolean;
  creator: string;
  deadline: bigint;
  proof: string | null;
  reward: bigint;
  worker: string | null;
}

/**
 * Event: BountyEvent
 */
export interface BountyEventEvent {
  name: "BountyEvent";
  data: {
    action: string;
    bounty_id: bigint;
  };
}
    export type ContractEvent = BountyEventEvent;
    