// 部署 BloomCertificate + 重部署 ProposalManager（含 NFT 治理权重）
// 运行：node scripts/deploy-cert.mjs
import "dotenv/config";
import { createPublicClient, createWalletClient, http, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { readFileSync } from "node:fs";

const CHAIN = {
  id: 10143,
  name: "Monad Testnet",
  rpc: "https://testnet-rpc.monad.xyz",
};

const ADDRESSES = {
  bloomToken: "0xf47813E5C56F233C878765c1aFc8BdFA444E3B69",
  treasury: "0x076A41451B988d7d2ab64C7624CC5dB3901d365C",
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

  const deploy = async (name, args) => {
    const artifact = loadArtifact(name);
    console.log(`部署 ${name}…`);
    let attempts = 0;
    while (attempts < 5) {
      attempts++;
      try {
        const hash = await walletClient.deployContract({
          abi: artifact.abi,
          bytecode: artifact.bytecode,
          args,
          ...FEE,
          gas: 5_000_000n,
        });
        const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 90_000 });
        if (receipt.status !== "success") throw new Error(`${name} 部署失败: ${hash}`);
        console.log(`  ✓ ${name} @ ${receipt.contractAddress}  (gas: ${receipt.gasUsed})`);
        await sleep(2000);
        return receipt.contractAddress;
      } catch (e) {
        console.warn(`  ⚠ 第 ${attempts}/5 次尝试失败: ${e.shortMessage || e.message}`);
        if (attempts >= 5) throw e;
        await sleep(4000);
      }
    }
  };

  // 1. BloomCertificate
  const certAddress = await deploy("BloomCertificate", [ADDRESSES.treasury]);

  // 2. 重部署 ProposalManager（新构造参数：token, treasury, certificate）
  const pmAddress = await deploy("ProposalManager", [
    ADDRESSES.bloomToken,
    ADDRESSES.treasury,
    certAddress,
  ]);

  // 3. Treasury.setProposalManager 指向新合约
  const treasuryArtifact = loadArtifact("Treasury");
  console.log("更新 Treasury.proposalManager…");
  let setAttempts = 0;
  while (setAttempts < 5) {
    setAttempts++;
    try {
      const txHash = await walletClient.writeContract({
        address: ADDRESSES.treasury,
        abi: treasuryArtifact.abi,
        functionName: "setProposalManager",
        args: [pmAddress],
        ...FEE,
        gas: 200_000n,
      });
      const txReceipt = await publicClient.waitForTransactionReceipt({ hash: txHash, timeout: 60_000 });
      if (txReceipt.status !== "success") throw new Error("setProposalManager 失败");
      console.log("  ✓ Treasury 已指向新 ProposalManager\n");
      break;
    } catch (e) {
      console.warn(`  ⚠ setProposalManager 第 ${setAttempts}/5 次失败: ${e.shortMessage || e.message}`);
      if (setAttempts >= 5) throw e;
      await sleep(4000);
    }
  }

  console.log("========== 部署完成 ==========");
  console.log(`BloomCertificate: ${certAddress}`);
  console.log(`ProposalManager: ${pmAddress}`);
}

main().catch((e) => {
  console.error("\n部署失败:", e.shortMessage || e.message);
  process.exit(1);
});
