// Demo 数据 —— 供提案广场与提案详情页共用
// 黑客松演示用静态数据（真实链上数据接入点：lib/contracts.ts）

export interface DemoMilestone {
  name: string;
  amount: number;
  completed?: boolean;
}

export interface DemoProposal {
  id: number;
  title: string;
  description: string;
  amount: number;
  votesFor: number;
  votesAgainst: number;
  status: string;
  timeLeft: string;
  proposer: string;
  beneficiary: string;
  milestones: DemoMilestone[];
  txHistory?: { from: string; to: string; amount: string; type: string }[];
}

export const DEMO_PROPOSALS: DemoProposal[] = [
  {
    id: 1,
    title: "云南山区小学操场翻新",
    description:
      "白河小学位于云南山区，操场已经破败超过 5 年。暴雨后积水成潭，数月无法使用。247 名学生至今没有安全的活动场地，体育课只能挤在教室走廊。\n\n本次翻新涵盖：地面平整硬化、排水系统铺设、塑胶跑道施工。工期约 3 个月，惠及全校师生及周边村落。",
    amount: 5,
    votesFor: 42,
    votesAgainst: 3,
    status: "投票中",
    timeLeft: "3 天 6 小时",
    proposer: "0xAb12...3Cd4",
    beneficiary: "白河小学",
    milestones: [
      { name: "第一阶段：地面平整 & 排水系统", amount: 2, completed: true },
      { name: "第二阶段：塑胶跑道铺设", amount: 3, completed: false },
    ],
    txHistory: [
      { from: "捐赠者 A", to: "国库", amount: "1 MON", type: "捐赠" },
      { from: "捐赠者 B", to: "国库", amount: "2 MON", type: "捐赠" },
      { from: "国库", to: "提案 #1", amount: "5 MON", type: "拨款" },
      { from: "提案 #1", to: "白河小学", amount: "2 MON", type: "拨付（第一阶段）" },
    ],
  },
  {
    id: 2,
    title: "山区儿童校车租赁",
    description:
      "为 80 名每天步行 2 小时以上往返学校的孩子提供安全校车接送服务，覆盖 5 条山路路线。租赁期一年，含司机工资、油费与保险。",
    amount: 3,
    votesFor: 28,
    votesAgainst: 12,
    status: "投票中",
    timeLeft: "5 天",
    proposer: "0xEf56...7Gh8",
    beneficiary: "联合校车服务社",
    milestones: [
      { name: "第一阶段：签订租赁合同并开通 2 条路线", amount: 1.5 },
      { name: "第二阶段：开通剩余 3 条路线", amount: 1.5 },
    ],
  },
  {
    id: 3,
    title: "乡村小学图书采购计划",
    description:
      "为三所乡村小学各配备 500 本优质童书，涵盖科普、文学、艺术类，丰富孩子们的课外阅读资源。书目由本地教师与公益机构联合审定。",
    amount: 2,
    votesFor: 35,
    votesAgainst: 5,
    status: "投票中",
    timeLeft: "4 天",
    proposer: "0xIj90...1Kl2",
    beneficiary: "三所乡村小学",
    milestones: [
      { name: "第一阶段：采购 750 本并配送", amount: 1 },
      { name: "第二阶段：采购剩余 750 本并配送", amount: 1 },
    ],
  },
  {
    id: 4,
    title: "川西净水深井工程",
    description:
      "在四川西部偏远山村修建 5 口深水井，解决 1200 名村民的清洁饮用水问题，配套净水过滤设备。",
    amount: 8,
    votesFor: 65,
    votesAgainst: 2,
    status: "已通过",
    timeLeft: "已完成",
    proposer: "0xMn34...5Op6",
    beneficiary: "川西净水合作社",
    milestones: [
      { name: "第一阶段：勘探选址 & 打 2 口井", amount: 3, completed: true },
      { name: "第二阶段：打剩余 3 口井", amount: 3 },
      { name: "第三阶段：净水设备安装", amount: 2 },
    ],
  },
  {
    id: 5,
    title: "为山区孤儿院捐赠高端电竞设备",
    description:
      "孩子们真的太苦了！请帮帮他们！我们急需一笔资金为孤儿院采购高端电竞设备，让孩子们接触前沿科技，感受世界的温暖。您的一份爱心，将改变孩子们的一生！",
    amount: 12,
    votesFor: 2,
    votesAgainst: 0,
    status: "投票中",
    timeLeft: "6 天",
    proposer: "0xXy88...9Zz1",
    beneficiary: "未披露",
    milestones: [
      { name: "第一阶段：采购电竞设备", amount: 6 },
      { name: "第二阶段：提升孩子幸福感", amount: 6 },
    ],
  },
];

export function getDemoProposal(id: string | number): DemoProposal | undefined {
  const numId = typeof id === "string" ? parseInt(id, 10) : id;
  return DEMO_PROPOSALS.find((p) => p.id === numId);
}
