// 部署 BloomAward（金葵终极荣誉 NFT）
// 运行：node scripts/deploy-award.mjs
import "dotenv/config";
import { createPublicClient, createWalletClient, http, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { readFileSync } from "node:fs";

const CHAIN = {
  id: 10143,
  name: "Monad Testnet",
  rpc: "https://testnet-rpc.monad.xyz",
};

// 显式 gas：公共 RPC 估算抽风；maxFee ≥ 600 Gwei 才会被打包
const FEE = {
  maxFeePerGas: 600_000_000_000n,
  maxPriorityFeePerGas: 3_000_000_000n,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadArtifact(name) {
  return JSON.parse(
    readFileSync(new URL(`../artifacts/contracts/${name}.sol/${name}.json`, import.meta.url), "utf8")
  );
}

async function main() {
  const rawPk = process.env.PRIVATE_KEY;
  if (!rawPk) throw new Error("缺少 PRIVATE_KEY 环境变量");
  const deployerPk = rawPk.startsWith("0x") ? rawPk : `0x${rawPk}`;

  const transport = http(CHAIN.rpc, { retryCount: 3, timeout: 30_000 });
  const publicClient = createPublicClient({ chain: CHAIN, transport });
  const deployer = privateKeyToAccount(deployerPk);
  const walletClient = createWalletClient({ chain: CHAIN, transport, account: deployer });

  console.log("部署者:", deployer.address);
  console.log("MON 余额:", formatEther(await publicClient.getBalance({ address: deployer.address })), "MON\n");

  const artifact = loadArtifact("BloomAward");
  console.log("部署 BloomAward…");
  let attempts = 0;
  while (attempts < 5) {
    attempts++;
    try {
      const hash = await walletClient.deployContract({
        abi: artifact.abi,
        bytecode: artifact.bytecode,
        args: [],
        ...FEE,
        gas: 5_000_000n,
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 90_000 });
      if (receipt.status !== "success") throw new Error(`BloomAward 部署失败: ${hash}`);
      console.log(`  ✓ BloomAward @ ${receipt.contractAddress}  (gas: ${receipt.gasUsed})`);
      console.log("\n========== 部署完成 ==========");
      console.log(`BloomAward: ${receipt.contractAddress}`);
      return;
    } catch (e) {
      console.warn(`  ⚠ 第 ${attempts}/5 次尝试失败: ${e.shortMessage || e.message}`);
      if (attempts >= 5) throw e;
      await sleep(4000);
    }
  }
}

main().catch((e) => {
  console.error("\n部署失败:", e.shortMessage || e.message);
  process.exit(1);
});
