import BloomTokenABI from "./contracts/BloomToken.json";
import TreasuryABI from "./contracts/Treasury.json";
import ProposalManagerABI from "./contracts/ProposalManager.json";
import MilestonePoolABI from "./contracts/MilestonePool.json";

// Monad Testnet deployment addresses (chain-10143)
export const CONTRACTS = {
  bloomToken: {
    address: "0xf47813E5C56F233C878765c1aFc8BdFA444E3B69" as `0x${string}`,
    abi: BloomTokenABI.abi,
  },
  treasury: {
    address: "0x076A41451B988d7d2ab64C7624CC5dB3901d365C" as `0x${string}`,
    abi: TreasuryABI.abi,
  },
  proposalManager: {
    address: "0x90c10527b0FF9A713E088c32C91F8EE4B2A9519c" as `0x${string}`,
    abi: ProposalManagerABI.abi,
  },
};

export { BloomTokenABI, TreasuryABI, ProposalManagerABI, MilestonePoolABI };
