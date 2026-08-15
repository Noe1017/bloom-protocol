// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";

/// @title MilestonePool
/// @notice Holds funds for a Bloom proposal and releases them phase-by-phase
///         after community verification. Deployed by ProposalManager.
contract MilestonePool is Ownable {
    address public treasury;
    address payable public beneficiary;

    uint256 public phaseCount;
    uint256 public currentPhase; // 0-indexed, starts at 0

    struct Milestone {
        string name;
        uint256 amount;
        bool released;
    }

    Milestone[] public milestones;

    event PhaseSubmitted(uint256 indexed phase, string proof);
    event PhaseVerified(uint256 indexed phase);
    event FundReleased(uint256 indexed phase, uint256 amount, address indexed to);
    event Refunded(uint256 amount);

    modifier onlyTreasury() {
        require(msg.sender == treasury, "Only Treasury");
        _;
    }

    constructor(
        address _treasury,
        address payable _beneficiary,
        string[] memory _names,
        uint256[] memory _amounts
    ) Ownable(msg.sender) {
        require(_treasury != address(0), "Invalid treasury");
        require(_beneficiary != address(0), "Invalid beneficiary");
        require(_names.length > 0, "Need milestones");
        require(_names.length == _amounts.length, "Arrays mismatch");

        treasury = _treasury;
        beneficiary = _beneficiary;
        phaseCount = _names.length;

        for (uint256 i = 0; i < _names.length; i++) {
            milestones.push(Milestone({
                name: _names[i],
                amount: _amounts[i],
                released: false
            }));
        }
    }

    /// @notice Proposer submits completion proof for the current phase.
    function submitProof(uint256 _phase, string calldata _proof) external onlyOwner {
        require(_phase == currentPhase, "Wrong phase");
        require(_phase < phaseCount, "Invalid phase");
        require(!milestones[_phase].released, "Already released");

        emit PhaseSubmitted(_phase, _proof);
    }

    /// @notice Community verifies the current phase and releases funds.
    ///         Called by the ProposalManager (or multi-sig in future).
    function verifyPhase(uint256 _phase) external onlyOwner {
        require(_phase == currentPhase, "Wrong phase");
        require(_phase < phaseCount, "Invalid phase");
        require(!milestones[_phase].released, "Already released");

        uint256 amount = milestones[_phase].amount;
        require(address(this).balance >= amount, "Insufficient balance");

        milestones[_phase].released = true;
        currentPhase++;

        (bool success, ) = beneficiary.call{value: amount}("");
        require(success, "Transfer failed");

        emit PhaseVerified(_phase);
        emit FundReleased(_phase, amount, beneficiary);
    }

    /// @notice Refund remaining funds back to treasury (if proposal incomplete).
    function refund() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds");

        // Mark all unreleased phases as released (to prevent partial release later)
        for (uint256 i = currentPhase; i < phaseCount; i++) {
            milestones[i].released = true;
        }

        (bool success, ) = treasury.call{value: balance}("");
        require(success, "Refund failed");

        emit Refunded(balance);
    }

    /// @notice Get all milestones.
    function getMilestones() external view returns (Milestone[] memory) {
        return milestones;
    }

    /// @notice Allow receiving MON from Treasury.
    receive() external payable {}
}
