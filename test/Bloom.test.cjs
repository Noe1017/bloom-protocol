const { expect } = require("chai");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox-viem/network-helpers");
const hre = require("hardhat");

describe("Bloom Protocol", function () {
  // --- Deployment fixture ---
  async function deployFixture() {
    const [deployer, donor1, donor2, proposer] = await hre.viem.getWalletClients();

    // Deploy BloomToken: 1 MON = 100 BLM
    const bloomToken = await hre.viem.deployContract("BloomToken", [100n]);

    // Deploy Treasury
    const treasury = await hre.viem.deployContract("Treasury", [bloomToken.address]);

    // Deploy BloomCertificate (善意凭证 NFT)
    const bloomCertificate = await hre.viem.deployContract("BloomCertificate", [
      treasury.address,
    ]);

    // Deploy ProposalManager (bloomToken, treasury, bloomCertificate)
    const proposalManager = await hre.viem.deployContract("ProposalManager", [
      bloomToken.address,
      treasury.address,
      bloomCertificate.address,
    ]);

    // Transfer ownership: BloomToken owner → Treasury (so Treasury can mint)
    await bloomToken.write.transferOwnership([treasury.address]);

    // Set ProposalManager in Treasury
    await treasury.write.setProposalManager([proposalManager.address]);

    return { bloomToken, treasury, bloomCertificate, proposalManager, deployer, donor1, donor2, proposer };
  }

  // ===== BloomToken =====
  describe("BloomToken", function () {
    it("should have correct name and symbol", async function () {
      const { bloomToken } = await loadFixture(deployFixture);
      expect(await bloomToken.read.name()).to.equal("Bloom Governance Token");
      expect(await bloomToken.read.symbol()).to.equal("BLM");
    });

    it("should have correct mint rate", async function () {
      const { bloomToken } = await loadFixture(deployFixture);
      expect(await bloomToken.read.mintRate()).to.equal(100n);
    });

    it("should only allow Treasury to mint", async function () {
      const { bloomToken, donor1 } = await loadFixture(deployFixture);
      await expect(
        bloomToken.write.mint([donor1.account.address, 1n * 10n ** 18n], { account: donor1.account })
      ).to.be.rejectedWith("OwnableUnauthorizedAccount");
    });
  });

  // ===== Treasury =====
  describe("Treasury", function () {
    it("should accept donation and mint BLM tokens", async function () {
      const { treasury, bloomToken, donor1 } = await loadFixture(deployFixture);

      const donateAmount = 1n * 10n ** 18n; // 1 MON

      // Donate
      await treasury.write.deposit({
        value: donateAmount,
        account: donor1.account,
      });

      // Check balance
      const balance = await treasury.read.getBalance();
      expect(balance).to.equal(donateAmount);

      // Check BLM minted (1 MON * 100 = 100 BLM)
      const blmBalance = await bloomToken.read.balanceOf([donor1.account.address]);
      expect(blmBalance).to.equal(donateAmount * 100n);
    });

    it("should track total donated", async function () {
      const { treasury, donor1 } = await loadFixture(deployFixture);

      await treasury.write.deposit({ value: 1n * 10n ** 18n, account: donor1.account });
      await treasury.write.deposit({ value: 2n * 10n ** 18n, account: donor1.account });

      const total = await treasury.read.totalDonated();
      expect(total).to.equal(3n * 10n ** 18n);
    });

    it("should reject zero donation", async function () {
      const { treasury, donor1 } = await loadFixture(deployFixture);
      await expect(
        treasury.write.deposit({ value: 0n, account: donor1.account })
      ).to.be.rejectedWith("Must send MON");
    });
  });

  // ===== ProposalManager =====
  describe("ProposalManager", function () {
    async function setupWithDonation() {
      const base = await deployFixture();
      // Donor1 donates 10 MON to get voting power
      await base.treasury.write.deposit({
        value: 10n * 10n ** 18n,
        account: base.donor1.account,
      });
      return base;
    }

    it("should create a proposal", async function () {
      const { proposalManager } = await loadFixture(setupWithDonation);

      await proposalManager.write.create(
        ["School Renovation", "Renovate a rural school playground", 5n * 10n ** 18n, "0x0000000000000000000000000000000000000001", ["Phase 1: Ground", "Phase 2: Track"], [2n * 10n ** 18n, 3n * 10n ** 18n]],
        { account: (await hre.viem.getWalletClients())[3].account }
      );

      const proposal = await proposalManager.read.getProposal([1n]);
      expect(proposal.title).to.equal("School Renovation");
      expect(proposal.amount).to.equal(5n * 10n ** 18n);
      expect(proposal.status).to.equal(0); // Status.Voting
    });

    it("should allow voting with BLM weight", async function () {
      const { proposalManager, donor1, proposer } = await loadFixture(setupWithDonation);

      // Create proposal
      await proposalManager.write.create(
        ["Test", "Desc", 5n * 10n ** 18n, "0x0000000000000000000000000000000000000001", ["Phase 1"], [5n * 10n ** 18n]],
        { account: proposer.account }
      );

      // Donor votes FOR
      await proposalManager.write.vote([1n, true], { account: donor1.account });

      const proposal = await proposalManager.read.getProposal([1n]);
      // Donor donated 10 MON → 1000 BLM → 1000 votes
      expect(proposal.votesFor).to.equal(1000n * 10n ** 18n);
    });

    it("should prevent double voting", async function () {
      const { proposalManager, donor1, proposer } = await loadFixture(setupWithDonation);

      await proposalManager.write.create(
        ["Test", "Desc", 5n * 10n ** 18n, "0x0000000000000000000000000000000000000001", ["Phase 1"], [5n * 10n ** 18n]],
        { account: proposer.account }
      );

      await proposalManager.write.vote([1n, true], { account: donor1.account });

      await expect(
        proposalManager.write.vote([1n, false], { account: donor1.account })
      ).to.be.rejectedWith("Already voted");
    });

    it("should reject milestone amounts that don't sum to total", async function () {
      const { proposalManager, proposer } = await loadFixture(setupWithDonation);

      await expect(
        proposalManager.write.create(
          ["Test", "Desc", 5n * 10n ** 18n, "0x0000000000000000000000000000000000000001", ["Phase 1", "Phase 2"], [2n * 10n ** 18n, 2n * 10n ** 18n]],
          { account: proposer.account }
        )
      ).to.be.rejectedWith("Milestones must sum to amount");
    });
  });

  // ===== BloomCertificate (善意凭证 NFT) =====
  describe("BloomCertificate", function () {
    it("should mint Seed tier and forward MON to treasury", async function () {
      const { bloomCertificate, treasury, donor1 } = await loadFixture(deployFixture);

      const price = 5n * 10n ** 16n; // 0.05 MON
      await bloomCertificate.write.mint([1n], {
        value: price,
        account: donor1.account,
      });

      expect(await bloomCertificate.read.balanceOf([donor1.account.address, 1n])).to.equal(1n);
      expect(await bloomCertificate.read.totalRaised()).to.equal(price);
      // 资金进入国库
      expect(await treasury.read.getBalance()).to.equal(price);
    });

    it("should compute voting power from held certificates", async function () {
      const { bloomCertificate, donor1 } = await loadFixture(deployFixture);

      await bloomCertificate.write.mint([2n], {
        value: 5n * 10n ** 17n, // 0.5 MON
        account: donor1.account,
      });

      // Sprout = 2,500 BLM weight
      expect(
        await bloomCertificate.read.votingPowerOf([donor1.account.address])
      ).to.equal(2500n * 10n ** 18n);
    });

    it("should reject mint when sold out or underpaid", async function () {
      const { bloomCertificate, donor1 } = await loadFixture(deployFixture);

      await expect(
        bloomCertificate.write.mint([1n], {
          value: 1n * 10n ** 16n, // 0.01 MON
          account: donor1.account,
        })
      ).to.be.rejectedWith("Insufficient payment");

      await expect(
        bloomCertificate.write.mint([99n], {
          value: 1n * 10n ** 18n,
          account: donor1.account,
        })
      ).to.be.rejectedWith("Invalid tier");
    });

    it("should let certificate vote with combined BLM + NFT weight", async function () {
      const { proposalManager, bloomCertificate, treasury, donor1, proposer } =
        await loadFixture(deployFixture);

      // donor1 捐 1 MON → 100 BLM
      await treasury.write.deposit({ value: 1n * 10n ** 18n, account: donor1.account });
      // donor1 购种子凭证 → +500 BLM 权重
      await bloomCertificate.write.mint([1n], {
        value: 5n * 10n ** 16n, // 0.05 MON
        account: donor1.account,
      });

      await proposalManager.write.create(
        ["Test", "Desc", 5n * 10n ** 18n, "0x0000000000000000000000000000000000000001", ["Phase 1"], [5n * 10n ** 18n]],
        { account: proposer.account }
      );

      await proposalManager.write.vote([1n, true], { account: donor1.account });

      const proposal = await proposalManager.read.getProposal([1n]);
      // 100 BLM + 500 BLM(NFT) = 600 BLM 权重
      expect(proposal.votesFor).to.equal(600n * 10n ** 18n);
    });
  });

  // ===== MilestonePool =====
  describe("MilestonePool", function () {
    it("should deploy with correct milestones", async function () {
      const milestonePool = await hre.viem.deployContract("MilestonePool", [
        "0x0000000000000000000000000000000000000001", // treasury
        "0x0000000000000000000000000000000000000002", // beneficiary
        ["Phase A", "Phase B"],
        [1n * 10n ** 18n, 2n * 10n ** 18n],
      ]);

      const milestones = await milestonePool.read.getMilestones();
      expect(milestones.length).to.equal(2);
      expect(milestones[0].name).to.equal("Phase A");
      expect(milestones[0].amount).to.equal(1n * 10n ** 18n);
    });
  });

  // ===== Full Flow =====
  describe("Full Flow: Donate → Vote → Execute → Release", function () {
    it("should complete the full lifecycle", async function () {
      const { treasury, bloomToken, proposalManager, donor1, donor2, proposer } =
        await loadFixture(deployFixture);

      // 1. Two donors contribute
      await treasury.write.deposit({ value: 5n * 10n ** 18n, account: donor1.account });
      await treasury.write.deposit({ value: 5n * 10n ** 18n, account: donor2.account });

      expect(await treasury.read.getBalance()).to.equal(10n * 10n ** 18n);

      // 2. Proposer creates proposal
      await proposalManager.write.create(
        ["School Renovation", "Rural school playground repair", 5n * 10n ** 18n, "0x0000000000000000000000000000000000000001", ["Phase 1: Ground", "Phase 2: Track"], [2n * 10n ** 18n, 3n * 10n ** 18n]],
        { account: proposer.account }
      );

      // 3. Both donors vote FOR
      await proposalManager.write.vote([1n, true], { account: donor1.account });
      await proposalManager.write.vote([1n, true], { account: donor2.account });

      // 4. Fast-forward past voting period
      await hre.network.provider.send("evm_increaseTime", [7 * 24 * 3600 + 1]);
      await hre.network.provider.send("evm_mine");

      // 5. Execute proposal
      await proposalManager.write.execute([1n]);

      const proposal = await proposalManager.read.getProposal([1n]);
      expect(proposal.status).to.equal(3); // Status.Executed
      expect(proposal.milestonePool).to.not.equal("0x0000000000000000000000000000000000000000");

      // 6. Verify treasury balance decreased
      expect(await treasury.read.getBalance()).to.equal(5n * 10n ** 18n);
    });
  });
});
