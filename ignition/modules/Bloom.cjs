const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

const BloomModule = buildModule("BloomModule", (m) => {
  // Deploy BloomToken with mint rate: 1 MON = 100 BLM
  const bloomToken = m.contract("BloomToken", [100n]);

  // Deploy Treasury, connected to BloomToken
  const treasury = m.contract("Treasury", [bloomToken]);

  // Deploy ProposalManager, connected to BloomToken and Treasury
  const proposalManager = m.contract("ProposalManager", [
    bloomToken,
    treasury,
  ]);

  // Set ProposalManager as the owner of BloomToken (to enable minting)
  m.call(bloomToken, "transferOwnership", [treasury]);

  // Set ProposalManager address in Treasury
  m.call(treasury, "setProposalManager", [proposalManager]);

  return { bloomToken, treasury, proposalManager };
});

module.exports = BloomModule;
