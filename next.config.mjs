/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // wagmi barrel pulls in Coinbase SDK with unfindable deps.
    // We only use injected connector. Stub unused connectors' dependencies.
    config.resolve.alias = {
      ...config.resolve.alias,
      "@x402/evm": false,
      "@x402/core": false,
      "@x402/svm": false,
      "@base-org/account": false,
      "@coinbase/cdp-sdk": false,
      // Suppress MetaMask SDK React Native warnings (unused in browser)
      "@react-native-async-storage/async-storage": false,
      // Suppress pino-pretty warnings
      "pino-pretty": false,
    };
    return config;
  },
};

export default nextConfig;
