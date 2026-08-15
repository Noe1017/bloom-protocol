// 临时脚本：查看演示钱包资金状态
import "dotenv/config";
import { createPublicClient, http, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { readFileSync } from "node:fs";

const CHAIN = { id: 10143, name: "Monad Testnet", rpc: "https://testnet-rpc.monad.xyz" };
const ADDRESSES = {
  bloomToken: "0xf47813E5C56F233C878765c1aFc8BdFA444E3B69",
  treasury: "0x076A41451B988d7d2ab64C7624CC5dB3901d365C",
  proposalManager: "0x90bbc1e6ff69462257453ee58d02e607db699032",
};
const TOKEN_ABI = JSON.parse(
  readFileSync(new URL("../lib/contracts/BloomToken.json", import.meta.url), "utf8")
).abi;

const client = createPublicClient({
  chain: CHAIN,
  transport: http(CHAIN.rpc, { retryCount: 3, timeout: 20_000 }),
});

const rawPk = process.env.PRIVATE_KEY;
const deployer = privateKeyToAccount(
  rawPk.startsWith("0x") ? rawPk : `0x${rawPk}`
);

const mon = await client.getBalance({ address: deployer.address });
const blm = await client.readContract({
  address: ADDRESSES.bloomToken,
  abi: TOKEN_ABI,
  functionName: "balanceOf",
  args: [deployer.address],
});
const treasuryMon = await client.getBalance({ address: ADDRESSES.treasury });

console.log("演示钱包:", deployer.address);
console.log("MON 余额:", formatEther(mon), "MON");
console.log("BLM 余额:", formatEther(blm), "BLM（投票权重）");
console.log("国库 MON:", formatEther(treasuryMon), "MON");
console.log("≈可投票数:", Number(formatEther(mon)) / 0.12, "票（单票 gas 预检 0.12 MON）");
