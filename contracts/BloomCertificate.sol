// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/// @title BloomCertificate
/// @notice 善意凭证 NFT（ERC-1155 三层）：
///         - 限量发行筹资：购买凭证的 MON 全额进入国库
///         - 治理权重：凭证持有者获得 BLM 等值的 DAO 投票权重
///         - 金额分层：种子 / 嫩芽 / 绽放 三档限量
contract BloomCertificate is ERC1155, Ownable, ReentrancyGuard {
    using Strings for uint256;

    struct Tier {
        uint256 price;      // MON 价格（wei）
        uint256 maxSupply;  // 限量
        uint256 minted;     // 已铸造
        uint256 voteWeight; // 治理权重（BLM 等值，wei，18 位）
    }

    address payable public treasury;
    uint256 public totalRaised;

    mapping(uint256 => Tier) public tiers; // tierId: 1=种子 2=嫩芽 3=绽放
    mapping(uint256 => string) public tierNames;

    event CertificateMinted(address indexed buyer, uint256 indexed tierId, uint256 amount);
    event FundsForwarded(uint256 amount);

    constructor(address payable _treasury) ERC1155("") Ownable(msg.sender) {
        require(_treasury != address(0), "Invalid treasury");
        treasury = _treasury;

        // 种子：0.05 MON × 1000 枚，权重 500 BLM
        tiers[1] = Tier(0.05 ether, 1000, 0, 500 ether);
        tierNames[1] = "Seed";
        // 嫩芽：0.5 MON × 200 枚，权重 2,500 BLM
        tiers[2] = Tier(0.5 ether, 200, 0, 2500 ether);
        tierNames[2] = "Sprout";
        // 绽放：2 MON × 50 枚，权重 10,000 BLM
        tiers[3] = Tier(2 ether, 50, 0, 10000 ether);
        tierNames[3] = "Bloom";
    }

    /// @notice 购买善意凭证：MON 全额进入国库，凭证即治理权重
    function mint(uint256 _tierId) external payable nonReentrant {
        Tier storage t = tiers[_tierId];
        require(t.price > 0, "Invalid tier");
        require(msg.value >= t.price, "Insufficient payment");
        require(t.minted < t.maxSupply, "Sold out");

        t.minted++;
        totalRaised += msg.value;
        _mint(msg.sender, _tierId, 1, "");

        // MON 全额进入国库（Treasury.receive 会计入 totalDonated）
        (bool ok, ) = treasury.call{value: msg.value}("");
        require(ok, "Forward failed");

        emit CertificateMinted(msg.sender, _tierId, msg.value);
        emit FundsForwarded(msg.value);
    }

    /// @notice 持有者治理权重 = Σ(各档持有数 × 档位权重)，BLM 等值（wei）
    function votingPowerOf(address _holder) external view returns (uint256) {
        uint256 power = 0;
        for (uint256 i = 1; i <= 3; i++) {
            power += balanceOf(_holder, i) * tiers[i].voteWeight;
        }
        return power;
    }

    /// @notice 三层元数据（on-chain data URI）
    function uri(uint256 _tierId) public view override returns (string memory) {
        require(tiers[_tierId].price > 0, "Invalid tier");
        return string.concat(
            "data:application/json,%7B%22name%22:%22Bloom%20",
            tierNames[_tierId],
            "%20Certificate%22,%22tier%22:",
            _tierId.toString(),
            ",%22voteWeight%22:%22",
            (tiers[_tierId].voteWeight / 1 ether).toString(),
            "%20BLM%22,%22donation%22:%22",
            (tiers[_tierId].price / 0.01 ether).toString(),
            "e-2%20MON%22%7D"
        );
    }
}
