// 预授金葵：授予卓越贡献者（幂等，已获授的跳过）
// 运行：node scripts/award-jinkui.mjs
import "dotenv/config";
import { createPublicClient, createWalletClient, http, keccak256, stringToHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { readFileSync } from "node:fs";

const CHAIN = { id: 10143, name: "Monad Testnet", rpc: "https://testnet-rpc.monad.xyz" };
const AWARD = "0xa9334cbbc2ceed93a0cdc46f0839a7e31bbeaf13";

const FEE = {
  maxFeePerGas: 600_000_000_000n,
  maxPriorityFeePerGas: 3_000_000_000n,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ABI = JSON.parse(
  readFileSync(new URL("../lib/contracts/BloomAward.json", import.meta.url), "utf8")
).abi;

async function main() {
  const rawPk = process.env.PRIVATE_KEY;
  if (!rawPk) throw new Error("缺少 PRIVATE_KEY 环境变量");
  const deployerPk = rawPk.startsWith("0x") ? rawPk : `0x${rawPk}`;

  const transport = http(CHAIN.rpc, { retryCount: 3, timeout: 30_000 });
  const publicClient = createPublicClient({ chain: CHAIN, transport });
  const deployer = privateKeyToAccount(deployerPk);
  const walletClient = createWalletClient({ chain: CHAIN, transport, account: deployer });

  // 首批获授者：b0（社区最大贡献者）、b1（校车提案主力支持者）
  const burners = Array.from({ length: 8 }, (_, i) =>
    privateKeyToAccount(keccak256(stringToHex(`bloom-burner-${i}`)))
  );
  const recipients = [burners[0].address, burners[1].address];

  let nonce = BigInt(await publicClient.getTransactionCount({ address: deployer.address, blockTag: "pending" }));

  for (const to of recipients) {
    const has = await publicClient.readContract({
      address: AWARD,
      abi: ABI,
      functionName: "balanceOf",
      args: [to, 1n],
    });
    if (has > 0n) {
      console.log(`  ${to} 已获授金葵，跳过`);
      continue;
    }
    let attempts = 0;
    while (attempts < 5) {
      attempts++;
      try {
        const hash = await walletClient.sendTransaction({
          to: AWARD,
          data: encodeAward(to),
          ...FEE,
          gas: 300_000n,
          nonce,
        });
        nonce++;
        const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 60_000 });
        if (receipt.status !== "success") throw new Error(`状态异常: ${receipt.status}`);
        console.log(`  ✓ 授予 ${to}`);
        await sleep(2000);
        break;
      } catch (e) {
        console.warn(`  ⚠ 第 ${attempts}/5 次尝试失败: ${e.shortMessage || e.message}`);
        if (attempts >= 5) throw e;
        await sleep(6000);
      }
    }
  }

  const total = await publicClient.readContract({
    address: AWARD,
    abi: ABI,
    functionName: "totalAwarded",
  });
  console.log(`\n金葵已授予: ${total} / 24`);
}

import { encodeFunctionData } from "viem";
const encodeAward = (to) => encodeFunctionData({ abi: ABI, functionName: "award", args: [to] });

main().catch((e) => {
  console.error("\n授予失败:", e.shortMessage || e.message);
  process.exit(1);
});
