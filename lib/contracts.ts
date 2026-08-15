import BloomTokenABI from "./contracts/BloomToken.json";
import TreasuryABI from "./contracts/Treasury.json";
import ProposalManagerABI from "./contracts/ProposalManager.json";
import MilestonePoolABI from "./contracts/MilestonePool.json";
import BloomCertificateABI from "./contracts/BloomCertificate.json";
import BloomAwardABI from "./contracts/BloomAward.json";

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
    address: "0x90bbc1e6ff69462257453ee58d02e607db699032" as `0x${string}`,
    abi: ProposalManagerABI.abi,
  },
  bloomCertificate: {
    address: "0x80903118dc5d2a56907a69904e1414b4f225fbb1" as `0x${string}`,
    abi: BloomCertificateABI.abi,
  },
  // 金葵：终极荣誉 NFT（不售卖，仅授予卓越贡献者，限量 24）
  bloomAward: {
    address: "0xa9334cbbc2ceed93a0cdc46f0839a7e31bbeaf13" as `0x${string}`,
    abi: BloomAwardABI.abi,
  },
};

export { BloomTokenABI, TreasuryABI, ProposalManagerABI, MilestonePoolABI, BloomCertificateABI, BloomAwardABI };
