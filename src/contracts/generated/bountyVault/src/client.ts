import {Bounty, ContractEvent} from './types.js';
import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  approve(args: { bounty_id: bigint; reviewer: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  upgrade(args: { new_wasm_hash: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  get_bounty(args: { bounty_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Bounty>>;
  submit_work(args: { bounty_id: bigint; worker: string | Address; proof: string }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  create_bounty(args: { creator: string | Address; reward: bigint; deadline: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAABkJvdW50eQAAAAAABgAAAAAAAAAIYXBwcm92ZWQAAAABAAAAAAAAAAdjcmVhdG9yAAAAABMAAAAAAAAACGRlYWRsaW5lAAAABgAAAAAAAAAFcHJvb2YAAAAAAAPoAAAAEAAAAAAAAAAGcmV3YXJkAAAAAAALAAAAAAAAAAZ3b3JrZXIAAAAAA+gAAAAT", "AAAABQAAAAAAAAAAAAAAC0JvdW50eUV2ZW50AAAAAAEAAAAMYm91bnR5X3ZhdWx0AAAAAgAAAAAAAAAGYWN0aW9uAAAAAAAQAAAAAQAAAAAAAAAJYm91bnR5X2lkAAAAAAAABgAAAAEAAAAC", "AAAAAAAAAAAAAAAHYXBwcm92ZQAAAAACAAAAAAAAAAlib3VudHlfaWQAAAAAAAAGAAAAAAAAAAhyZXZpZXdlcgAAABMAAAAA", "AAAAAAAAAAAAAAAHdXBncmFkZQAAAAABAAAAAAAAAA1uZXdfd2FzbV9oYXNoAAAAAAAD7gAAACAAAAAA", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAAKZ2V0X2JvdW50eQAAAAAAAQAAAAAAAAAJYm91bnR5X2lkAAAAAAAABgAAAAEAAAfQAAAABkJvdW50eQAA", "AAAAAAAAAAAAAAALc3VibWl0X3dvcmsAAAAAAwAAAAAAAAAJYm91bnR5X2lkAAAAAAAABgAAAAAAAAAGd29ya2VyAAAAAAATAAAAAAAAAAVwcm9vZgAAAAAAABAAAAAA", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAEAAAAAAAAABWFkbWluAAAAAAAAEwAAAAA=", "AAAAAAAAAAAAAAANY3JlYXRlX2JvdW50eQAAAAAAAAMAAAAAAAAAB2NyZWF0b3IAAAAAEwAAAAAAAAAGcmV3YXJkAAAAAAALAAAAAAAAAAhkZWFkbGluZQAAAAYAAAABAAAABg=="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    approve : this.txFromJson<void>,  upgrade : this.txFromJson<void>,  version : this.txFromJson<number>,  get_bounty : this.txFromJson<Bounty>,  submit_work : this.txFromJson<void>,  create_bounty : this.txFromJson<bigint>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "BountyEvent" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  bountyEventEventFilter(topicValues?: { action?: string; bounty_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("BountyEvent", topicValues);
  }
}