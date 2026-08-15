// 演示数据链上化脚本 —— 黑客松演示专用（幂等，可安全重跑）
// 1. 派生 8 个社区 burner 钱包，通过真实捐赠（Treasury.deposit）铸造 BLM 投票权
// 2. 部署 5 个演示提案（含诈骗案例 #5）
// 3. 按演示剧本投出社区票（#1: 42/3, #2: 28/12, #3: 35/5, #4: 65/2, #5: 2/0）
// 4. 给演示钱包铸造 50 BLM —— 现场对 #5 投出「反对票」的戏码留给演示时打
// 运行：node scripts/seed-demo.mjs
import "dotenv/config";
import {
  createPublicClient,
  createWalletClient,
  http,
  parseEther,
  formatEther,
  keccak256,
  stringToHex,
} from "viem";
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
  proposalManager: "0x90bbc1e6ff69462257453ee58d02e607db699032",
};

const loadAbi = (name) =>
  JSON.parse(
    readFileSync(new URL(`../lib/contracts/${name}.json`, import.meta.url), "utf8")
  ).abi;

const PM_ABI = loadAbi("ProposalManager");
const TREASURY_ABI = loadAbi("Treasury");
const TOKEN_ABI = loadAbi("BloomToken");

// ---------- 演示提案（与 lib/demo-data.ts 一致） ----------
const PROPOSALS = [
  {
    title: "云南山区小学操场翻新",
    description:
      "白河小学位于云南山区，操场已经破败超过 5 年。暴雨后积水成潭，数月无法使用。247 名学生至今没有安全的活动场地，体育课只能挤在教室走廊。\n\n本次翻新涵盖：地面平整硬化、排水系统铺设、塑胶跑道施工。工期约 3 个月，惠及全校师生及周边村落。",
    amount: "5",
    beneficiary: 0, // burner 索引
    milestones: [
      { name: "第一阶段：地面平整 & 排水系统", amount: "2" },
      { name: "第二阶段：塑胶跑道铺设", amount: "3" },
    ],
  },
  {
    title: "山区儿童校车租赁",
    description:
      "为 80 名每天步行 2 小时以上往返学校的孩子提供安全校车接送服务，覆盖 5 条山路路线。租赁期一年，含司机工资、油费与保险。",
    amount: "3",
    beneficiary: 1,
    milestones: [
      { name: "第一阶段：签订租赁合同并开通 2 条路线", amount: "1.5" },
      { name: "第二阶段：开通剩余 3 条路线", amount: "1.5" },
    ],
  },
  {
    title: "乡村小学图书采购计划",
    description:
      "为三所乡村小学各配备 500 本优质童书，涵盖科普、文学、艺术类，丰富孩子们的课外阅读资源。书目由本地教师与公益机构联合审定。",
    amount: "2",
    beneficiary: 2,
    milestones: [
      { name: "第一阶段：采购 750 本并配送", amount: "1" },
      { name: "第二阶段：采购剩余 750 本并配送", amount: "1" },
    ],
  },
  {
    title: "川西净水深井工程",
    description:
      "在四川西部偏远山村修建 5 口深水井，解决 1200 名村民的清洁饮用水问题，配套净水过滤设备。",
    amount: "8",
    beneficiary: 3,
    milestones: [
      { name: "第一阶段：勘探选址 & 打 2 口井", amount: "3" },
      { name: "第二阶段：打剩余 3 口井", amount: "3" },
      { name: "第三阶段：净水设备安装", amount: "2" },
    ],
  },
  {
    title: "为山区孤儿院捐赠高端电竞设备",
    description:
      "孩子们真的太苦了！请帮帮他们！我们急需一笔资金为孤儿院采购高端电竞设备，让孩子们接触前沿科技，感受世界的温暖。您的一份爱心，将改变孩子们的一生！",
    amount: "12",
    beneficiary: 7,
    milestones: [
      { name: "第一阶段：采购电竞设备", amount: "6" },
      { name: "第二阶段：提升孩子幸福感", amount: "6" },
    ],
  },
];

// ---------- 投票剧本（burner, proposalId 从 1 开始, support, 权重 BLM） ----------
const VOTE_PLAN = [
  // #1 云南操场：42 支持 / 3 反对
  { burner: 0, proposal: 1, support: true, blm: 10 },
  { burner: 1, proposal: 1, support: true, blm: 8 },
  { burner: 2, proposal: 1, support: true, blm: 7 },
  { burner: 3, proposal: 1, support: true, blm: 6 },
  { burner: 4, proposal: 1, support: true, blm: 6 },
  { burner: 5, proposal: 1, support: true, blm: 5 },
  { burner: 6, proposal: 1, support: false, blm: 3 },
  // #2 校车：28 / 12
  { burner: 0, proposal: 2, support: true, blm: 10 },
  { burner: 1, proposal: 2, support: true, blm: 7 },
  { burner: 2, proposal: 2, support: true, blm: 6 },
  { burner: 3, proposal: 2, support: true, blm: 5 },
  { burner: 4, proposal: 2, support: false, blm: 7 },
  { burner: 5, proposal: 2, support: false, blm: 5 },
  // #3 图书：35 / 5
  { burner: 0, proposal: 3, support: true, blm: 8 },
  { burner: 1, proposal: 3, support: true, blm: 7 },
  { burner: 2, proposal: 3, support: true, blm: 7 },
  { burner: 3, proposal: 3, support: true, blm: 7 },
  { burner: 4, proposal: 3, support: true, blm: 6 },
  { burner: 5, proposal: 3, support: false, blm: 5 },
  // #4 深水井：65 / 2
  { burner: 0, proposal: 4, support: true, blm: 12 },
  { burner: 1, proposal: 4, support: true, blm: 11 },
  { burner: 2, proposal: 4, support: true, blm: 10 },
  { burner: 3, proposal: 4, support: true, blm: 9 },
  { burner: 4, proposal: 4, support: true, blm: 8 },
  { burner: 5, proposal: 4, support: true, blm: 8 },
  { burner: 6, proposal: 4, support: true, blm: 7 },
  { burner: 7, proposal: 4, support: false, blm: 2 },
  // #5 电竞骗捐：2 支持 / 0 反对（反对票留给演示现场）
  { burner: 7, proposal: 5, support: true, blm: 2 },
];

const DEMO_BLM_TARGET = 100n; // 演示钱包现场投票权重（BLM）
const GAS_BUFFER = parseEther("0.5"); // 每个 burner 的 gas 预算（单票预检 0.12，最多 3 票）
// 显式 gas 参数：公共 RPC 估算会抽风；实测 maxFee 必须 ≥ 600 Gwei 才会被打包
const FEE = {
  maxFeePerGas: 600_000_000_000n, // 600 Gwei 上限（实际按 base fee 支付，约 102 Gwei）
  maxPriorityFeePerGas: 3_000_000_000n,
};
const GAS_LIMIT = {
  transfer: 21_000n,
  deposit: 200_000n,
  create: 2_000_000n,
  // vote() 现需调用 bloomCertificate.votingPowerOf()，实测 200k gas 会 out-of-gas 回滚，需 ≥ 300k
  vote: 500_000n,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const rawPk = process.env.PRIVATE_KEY;
  if (!rawPk) throw new Error("缺少 PRIVATE_KEY 环境变量");
  const deployerPk = rawPk.startsWith("0x") ? rawPk : `0x${rawPk}`;

  const transport = http(CHAIN.rpc, { retryCount: 3, timeout: 30_000 });
  const publicClient = createPublicClient({ chain: CHAIN, transport });

  const deployer = privateKeyToAccount(deployerPk);
  // 持久 client：nonce 由脚本显式管理，避免 RPC 滞后导致 nonce 撞车
  const deployerClient = createWalletClient({ chain: CHAIN, transport, account: deployer });

  const blmOf = (addr) =>
    publicClient.readContract({
      address: ADDRESSES.bloomToken,
      abi: TOKEN_ABI,
      functionName: "balanceOf",
      args: [addr],
    });

  console.log("演示钱包:", deployer.address);
  console.log("MON 余额:", formatEther(await publicClient.getBalance({ address: deployer.address })), "MON\n");

  // ---- 前置状态检查 ----
  const proposalCount = await publicClient.readContract({
    address: ADDRESSES.proposalManager,
    abi: PM_ABI,
    functionName: "proposalCount",
  });
  const tokenOwner = await publicClient.readContract({
    address: ADDRESSES.bloomToken,
    abi: TOKEN_ABI,
    functionName: "owner",
  });
  const treasuryManager = await publicClient.readContract({
    address: ADDRESSES.treasury,
    abi: TREASURY_ABI,
    functionName: "proposalManager",
  });

  if (tokenOwner.toLowerCase() !== ADDRESSES.treasury.toLowerCase())
    throw new Error("BloomToken owner 不是 Treasury，合约接线异常，请检查部署");
  if (treasuryManager.toLowerCase() !== ADDRESSES.proposalManager.toLowerCase())
    throw new Error("Treasury.proposalManager 未指向 ProposalManager");

  // ---- 1. 派生 burner 钱包（持久 client + 显式 nonce） ----
  const burners = Array.from({ length: 8 }, (_, i) =>
    privateKeyToAccount(keccak256(stringToHex(`bloom-burner-${i}`)))
  );
  const burnerClients = burners.map((acc) =>
    createWalletClient({ chain: CHAIN, transport, account: acc })
  );

  // 显式 nonce 表：初始从 pending 读取，之后手动递增
  // 注意：Monad 公共 RPC 返回 number 型 nonce，必须显式 BigInt() 转换
  const nextNonce = async (client, addr) =>
    BigInt(await publicClient.getTransactionCount({ address: addr, blockTag: "pending" }));
  const nonceMap = new Map();
  const sendAndWait = async (client, addr, tx) => {
    let attempts = 0;
    while (attempts < 4) {
      attempts++;
      if (!nonceMap.has(addr)) nonceMap.set(addr, await nextNonce(client, addr));
      const nonce = nonceMap.get(addr);
      try {
        const hash = await client.sendTransaction({ ...tx, ...FEE, nonce });
        nonceMap.set(addr, nonce + 1n);
        const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 60_000 });
        if (receipt.status !== "success") {
          throw new Error(`tx ${hash.slice(0, 14)}… 状态异常: ${receipt.status}`);
        }
        await sleep(300);
        return hash;
      } catch (e) {
        console.warn(`  ⚠ 第 ${attempts}/4 次尝试失败: ${e.shortMessage || e.message}`);
        if (attempts >= 4) throw e;
        await sleep(6000);
      }
    }
  };

  // 每个 burner 需要的 BLM 总量
  const blmNeed = burners.map(() => 0n);
  for (const v of VOTE_PLAN) blmNeed[v.burner] += BigInt(v.blm);
  console.log("burner BLM 配额:", blmNeed.map((n) => n.toString()).join(", "));

  // ---- 2. 按差额补 gas + 补捐赠（幂等） ----
  console.log("\n[1/3] 补 gas + 差额捐赠…");
  for (let i = 0; i < burners.length; i++) {
    const addr = burners[i].address;
    const monBalance = await publicClient.getBalance({ address: addr });
    const blmBalance = await blmOf(addr);
    const blmDeficit = blmNeed[i] - blmBalance; // 还差多少 BLM
    const depositMon = blmDeficit > 0n ? (blmDeficit * parseEther("1")) / 100n : 0n; // BLM = MON × 100
    const target = depositMon > 0n ? depositMon + GAS_BUFFER : GAS_BUFFER;
    const topUp = target > monBalance ? target - monBalance : 0n;

    if (topUp > 0n) {
      await sendAndWait(deployerClient, deployer.address, { to: addr, value: topUp, gas: GAS_LIMIT.transfer });
      process.stdout.write(`  burner${i} 补发 ${formatEther(topUp)} MON\n`);
    }
    if (depositMon > 0n) {
      await sendAndWait(burnerClients[i], addr, {
        to: ADDRESSES.treasury,
        data: encodeDeposit(),
        value: depositMon,
        gas: GAS_LIMIT.deposit,
      });
      console.log(`  burner${i} 捐赠 ${formatEther(depositMon)} MON → ${blmDeficit} BLM`);
    } else {
      console.log(`  burner${i} BLM 已足额，跳过`);
    }
  }

  // ---- 3. 演示钱包差额捐赠 ----
  const demoBlm = await blmOf(deployer.address);
  if (demoBlm < DEMO_BLM_TARGET) {
    const deficit = DEMO_BLM_TARGET - demoBlm;
    const depositMon = (deficit * parseEther("1")) / 100n;
    await sendAndWait(deployerClient, deployer.address, {
      to: ADDRESSES.treasury,
      data: encodeDeposit(),
      value: depositMon,
      gas: GAS_LIMIT.deposit,
    });
    console.log(`\n演示钱包 捐赠 ${formatEther(depositMon)} MON → ${deficit} BLM（现场反对票权重）`);
  } else {
    console.log("\n演示钱包 BLM 已足额，跳过");
  }

  // ---- 4. 创建 5 个演示提案 ----
  console.log("\n[2/3] 创建演示提案…");
  if (proposalCount > 0n) {
    console.log(`链上已有 ${proposalCount} 个提案，跳过创建`);
  } else {
    for (let i = 0; i < PROPOSALS.length; i++) {
      const p = PROPOSALS[i];
      await sendAndWait(deployerClient, deployer.address, {
        to: ADDRESSES.proposalManager,
        data: encodeCreate(p, burners[p.beneficiary].address),
        gas: GAS_LIMIT.create,
      });
      console.log(`  #${i + 1} ${p.title} (${p.amount} MON) 已创建`);
    }
  }

  // 读取加重试：公共 RPC 偶发 429/空结果
  const readWithRetry = async (fn, attempts = 5) => {
    for (let i = 0; i < attempts; i++) {
      try {
        const v = await fn();
        if (v === undefined || v === null) throw new Error("空结果");
        return v;
      } catch (e) {
        if (i === attempts - 1) throw e;
        await sleep(6000);
      }
    }
  };

  // ---- 5. 投社区票（跳过已投） ----
  console.log("\n[3/3] 投社区票…");
  for (const v of VOTE_PLAN) {
    const alreadyVoted = await readWithRetry(() =>
      publicClient.readContract({
        address: ADDRESSES.proposalManager,
        abi: PM_ABI,
        functionName: "hasVoted",
        args: [BigInt(v.proposal), burners[v.burner].address],
      })
    );
    if (alreadyVoted) {
      console.log(`  b${v.burner} #${v.proposal} 已投过，跳过`);
      continue;
    }
    await sendAndWait(burnerClients[v.burner], burners[v.burner].address, {
      to: ADDRESSES.proposalManager,
      data: encodeVote(v),
      gas: GAS_LIMIT.vote,
    });
    process.stdout.write(`  b${v.burner} ${v.support ? "支持" : "反对"} #${v.proposal} (${v.blm} BLM)\n`);
  }

  // ---- 汇总 ----
  // 注意：合约 vote() 权重 = 投票人 BLM 全额（非分票权重），实际票数与 mock 不同，UI 将读链上真值
  console.log("\n========== 链上最终状态 ==========");
  for (let i = 1; i <= PROPOSALS.length; i++) {
    const p = await readWithRetry(() =>
      publicClient.readContract({
        address: ADDRESSES.proposalManager,
        abi: PM_ABI,
        functionName: "proposals",
        args: [BigInt(i)],
      })
    );
    // struct 解码为数组：[0]id [1]proposer [2]title [3]description [4]amount
    // [5]beneficiary [6]aiReportHash [7]createdAt [8]votingEnds [9]votesFor [10]votesAgainst
    console.log(`#${i} ${String(p[2]).padEnd(20, " ")} 支持 ${p[9]} / 反对 ${p[10]}`);
  }
  const treasuryBalance = await readWithRetry(() =>
    publicClient.getBalance({ address: ADDRESSES.treasury })
  );
  const finalDemoBlm = await readWithRetry(() => blmOf(deployer.address));
  console.log(`\n国库余额: ${formatEther(treasuryBalance)} MON`);
  console.log(`演示钱包 BLM: ${finalDemoBlm}（现场投票权重）`);
  console.log(`演示钱包 MON: ${formatEther(await publicClient.getBalance({ address: deployer.address }))} MON`);
  console.log("\nSeeding 完成 ✓");
}

// viem 编码工具（从 ABI 编码函数调用）
import { encodeFunctionData } from "viem";

const encodeDeposit = () =>
  encodeFunctionData({ abi: TREASURY_ABI, functionName: "deposit" });

const encodeCreate = (p, beneficiary) =>
  encodeFunctionData({
    abi: PM_ABI,
    functionName: "create",
    args: [
      p.title,
      p.description,
      parseEther(p.amount),
      beneficiary,
      p.milestones.map((m) => m.name),
      p.milestones.map((m) => parseEther(m.amount)),
    ],
  });

const encodeVote = (v) =>
  encodeFunctionData({
    abi: PM_ABI,
    functionName: "vote",
    args: [BigInt(v.proposal), v.support],
  });

main().catch((e) => {
  console.error("\nSeeding 失败:", e.shortMessage || e.message);
  console.error(e.stack);
  process.exit(1);
});
