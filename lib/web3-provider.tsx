"use client";

import { WagmiProvider, createConfig, http } from "wagmi";
import { fallback } from "viem";
import { mainnet } from "wagmi/chains";
import { injected } from "@wagmi/connectors";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const queryClient = new QueryClient();

// Monad Testnet
const monadTestnet = {
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
  rpcUrls: { default: { http: ["https://testnet-rpc.monad.xyz", "https://monad-testnet.drpc.org"] } },
  blockExplorers: { default: { name: "MonadScan", url: "https://testnet.monadscan.com" } },
} as const satisfies Parameters<typeof createConfig>[0]["chains"][number];

const config = createConfig({
  // 关键：ssr: true 让 wagmi 延迟到挂载后（useEffect）才从 localStorage 恢复钱包连接。
  // 默认 ssr: false 会在模块初始化时同步恢复连接状态，导致已连接钱包的浏览器刷新页面时
  // 客户端首帧渲染"已连接"UI，与服务端渲染的"连接钱包"按钮不一致 → React hydration 报错。
  ssr: true,
  chains: [monadTestnet, mainnet],
  connectors: [injected()],
  transports: {
    // 官方 RPC 偶尔 429 限流导致数据短暂缺失，加 DRPC 备用端点自动降级切换
    [monadTestnet.id]: fallback([http("https://testnet-rpc.monad.xyz"), http("https://monad-testnet.drpc.org")]),
    [mainnet.id]: http(),
  },
});

export { config };

export function Web3Provider({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
