// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./BloomToken.sol";

/// @title Treasury
/// @notice Accepts MON donations and mints BLM governance tokens.
///         Only the ProposalManager can release funds to milestone pools.
contract Treasury is Ownable, ReentrancyGuard {
    BloomToken public bloomToken;
    address public proposalManager;

    uint256 public totalDonated;

    event Deposited(address indexed donor, uint256 amount, uint256 tokensMinted);
    event Released(address indexed proposal, uint256 amount);
    event ProposalManagerUpdated(address indexed oldManager, address indexed newManager);

    modifier onlyProposalManager() {
        require(msg.sender == proposalManager, "Only ProposalManager");
        _;
    }

    constructor(address _bloomToken) Ownable(msg.sender) {
        require(_bloomToken != address(0), "Invalid token address");
        bloomToken = BloomToken(_bloomToken);
    }

    /// @notice Donate MON to the treasury. Donor receives BLM governance tokens.
    function deposit() external payable nonReentrant {
        require(msg.value > 0, "Must send MON");

        totalDonated += msg.value;

        uint256 tokens = bloomToken.mint(msg.sender, msg.value);

        emit Deposited(msg.sender, msg.value, tokens);
    }

    /// @notice Release funds to a milestone pool. Only ProposalManager.
    function release(address payable recipient, uint256 amount)
        external
        onlyProposalManager
        nonReentrant
    {
        require(amount > 0, "Amount must be > 0");
        require(address(this).balance >= amount, "Insufficient balance");

        (bool success, ) = recipient.call{value: amount}("");
        require(success, "Transfer failed");

        emit Released(recipient, amount);
    }

    /// @notice Set the ProposalManager address. Only owner.
    function setProposalManager(address _manager) external onlyOwner {
        require(_manager != address(0), "Invalid address");
        emit ProposalManagerUpdated(proposalManager, _manager);
        proposalManager = _manager;
    }

    /// @notice Get treasury MON balance.
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /// @notice Allow receiving MON directly.
    receive() external payable {
        totalDonated += msg.value;
    }
}
