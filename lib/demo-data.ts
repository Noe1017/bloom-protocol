// Demo 展示附加数据 —— 链上之外仅存的「叙事包装层」
// 链上（ProposalManager）提供全部事实数据：标题/描述/金额/票数/里程碑/状态/受益地址
// 这里只保留链上没有的展示信息：受益方名称（beneficiary 在链上是地址）

export interface DemoExtra {
  beneficiaryName: string;
}

export const DEMO_EXTRAS: Record<number, DemoExtra> = {
  1: { beneficiaryName: "白河小学" },
  2: { beneficiaryName: "联合校车服务社" },
  3: { beneficiaryName: "三所乡村小学" },
  4: { beneficiaryName: "川西净水合作社" },
  5: { beneficiaryName: "未披露" },
};

export function getDemoExtra(id: number): DemoExtra | undefined {
  return DEMO_EXTRAS[id];
}
