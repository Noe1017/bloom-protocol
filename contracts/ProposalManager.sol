// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./BloomToken.sol";
import "./Treasury.sol";
import "./MilestonePool.sol";
import "./BloomCertificate.sol";

/// @title ProposalManager
/// @notice Manages the lifecycle of Bloom proposals: creation, voting, and execution.
///         Approved proposals spawn MilestonePool contracts for phased fund release.
contract ProposalManager is Ownable {
    BloomToken public bloomToken;
    Treasury public treasury;
    BloomCertificate public bloomCertificate;

    uint256 public proposalCount;
    uint256 public votingPeriod = 7 days;
    uint256 public quorumPercent = 10; // 10% of total BLM supply

    enum Status { Voting, Approved, Rejected, Executed, Cancelled }

    struct Proposal {
        uint256 id;
        address proposer;
        string title;
        string description;
        uint256 amount;          // MON requested
        address payable beneficiary;
        bytes32 aiReportHash;    // AI 审计报告哈希（IPFS CID 或内容哈希），锚定审计结果
        uint256 createdAt;
        uint256 votingEnds;
        uint256 votesFor;
        uint256 votesAgainst;
        Status status;
        address milestonePool;  // spawned after approval
        // Milestone config (stored for MilestonePool creation)
        string[] milestoneNames;
        uint256[] milestoneAmounts;
    }

    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(address => bool)) public votedFor; // true=for, false=against

    event ProposalCreated(
        uint256 indexed id,
        address indexed proposer,
        string title,
        uint256 amount,
        uint256 votingEnds
    );
    event Voted(uint256 indexed id, address indexed voter, bool support, uint256 weight);
    event ProposalApproved(uint256 indexed id, address milestonePool);
    event ProposalRejected(uint256 indexed id);
    event ProposalCancelled(uint256 indexed id);
    event MilestonePoolCreated(uint256 indexed proposalId, address pool);
    event AIReportAnchored(uint256 indexed id, bytes32 reportHash);

    modifier onlyDuringVoting(uint256 _proposalId) {
        require(proposals[_proposalId].status == Status.Voting, "Not in voting");
        require(block.timestamp <= proposals[_proposalId].votingEnds, "Voting ended");
        _;
    }

    constructor(
        address _bloomToken,
        address payable _treasury,
        address _bloomCertificate
    ) Ownable(msg.sender) {
        require(_bloomToken != address(0), "Invalid token");
        require(_treasury != address(0), "Invalid treasury");
        require(_bloomCertificate != address(0), "Invalid certificate");
        bloomToken = BloomToken(_bloomToken);
        treasury = Treasury(_treasury);
        bloomCertificate = BloomCertificate(_bloomCertificate);
    }

    /// @notice Create a new funding proposal.
    /// @param _title Short title
    /// @param _description Detailed description
    /// @param _amount Total MON requested
    /// @param _beneficiary Final recipient address
    /// @param _milestoneNames Names of each milestone phase
    /// @param _milestoneAmounts MON amounts per milestone (must sum to _amount)
    function create(
        string calldata _title,
        string calldata _description,
        uint256 _amount,
        address payable _beneficiary,
        string[] calldata _milestoneNames,
        uint256[] calldata _milestoneAmounts
    ) external returns (uint256) {
        require(_amount > 0, "Amount must be > 0");
        require(_beneficiary != address(0), "Invalid beneficiary");
        require(_milestoneNames.length > 0, "Need milestones");
        require(
            _milestoneNames.length == _milestoneAmounts.length,
            "Milestone arrays mismatch"
        );

        uint256 milestoneSum = 0;
        for (uint256 i = 0; i < _milestoneAmounts.length; i++) {
            milestoneSum += _milestoneAmounts[i];
        }
        require(milestoneSum == _amount, "Milestones must sum to amount");

        proposalCount++;
        uint256 id = proposalCount;

        proposals[id] = Proposal({
            id: id,
            proposer: msg.sender,
            title: _title,
            description: _description,
            amount: _amount,
            beneficiary: _beneficiary,
            aiReportHash: bytes32(0),
            createdAt: block.timestamp,
            votingEnds: block.timestamp + votingPeriod,
            votesFor: 0,
            votesAgainst: 0,
            status: Status.Voting,
            milestonePool: address(0),
            milestoneNames: _milestoneNames,
            milestoneAmounts: _milestoneAmounts
        });

        emit ProposalCreated(id, msg.sender, _title, _amount, proposals[id].votingEnds);
        return id;
    }

    /// @notice Vote on a proposal. Voting weight = BLM balance + 善意凭证治理权重.
    function vote(uint256 _proposalId, bool _support) external onlyDuringVoting(_proposalId) {
        require(!hasVoted[_proposalId][msg.sender], "Already voted");

        uint256 weight = bloomToken.balanceOf(msg.sender) + bloomCertificate.votingPowerOf(msg.sender);
        require(weight > 0, "No voting power");

        hasVoted[_proposalId][msg.sender] = true;
        votedFor[_proposalId][msg.sender] = _support;

        if (_support) {
            proposals[_proposalId].votesFor += weight;
        } else {
            proposals[_proposalId].votesAgainst += weight;
        }

        emit Voted(_proposalId, msg.sender, _support, weight);
    }

    /// @notice Execute an approved proposal: spawn a MilestonePool and transfer funds.
    function execute(uint256 _proposalId) external {
        Proposal storage p = proposals[_proposalId];
        require(p.status == Status.Voting, "Not in voting state");
        require(block.timestamp > p.votingEnds, "Voting not ended");

        uint256 totalSupply = bloomToken.totalSupply();
        uint256 quorum = (totalSupply * quorumPercent) / 100;

        if (p.votesFor > p.votesAgainst && p.votesFor >= quorum) {
            p.status = Status.Approved;

            // Deploy milestone pool
            MilestonePool pool = new MilestonePool(
                address(treasury),
                p.beneficiary,
                p.milestoneNames,
                p.milestoneAmounts
            );
            p.milestonePool = address(pool);

            // Transfer funds from Treasury to MilestonePool
            treasury.release(payable(address(pool)), p.amount);

            p.status = Status.Executed;
            emit MilestonePoolCreated(_proposalId, address(pool));
            emit ProposalApproved(_proposalId, address(pool));
        } else {
            p.status = Status.Rejected;
            emit ProposalRejected(_proposalId);
        }
    }

    /// @notice Cancel a proposal that failed to meet quorum (anyone can trigger after voting ends).
    function cancel(uint256 _proposalId) external {
        Proposal storage p = proposals[_proposalId];
        require(p.status == Status.Voting, "Not in voting");
        require(block.timestamp > p.votingEnds, "Voting not ended");

        p.status = Status.Cancelled;
        emit ProposalCancelled(_proposalId);
    }

    /// @notice Set voting period (seconds). Only owner.
    function setVotingPeriod(uint256 _period) external onlyOwner {
        votingPeriod = _period;
    }

    /// @notice Set quorum percent. Only owner.
    function setQuorumPercent(uint256 _percent) external onlyOwner {
        require(_percent <= 100, "Max 100%");
        quorumPercent = _percent;
    }

    /// @notice Anchor the AI audit report hash for a proposal. Can only be set once.
    /// @param _proposalId Target proposal
    /// @param _reportHash Hash of the AI-generated audit report (content hash / IPFS CID)
    function setAIReportHash(uint256 _proposalId, bytes32 _reportHash) external {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Invalid proposal");
        require(_reportHash != bytes32(0), "Empty hash");
        require(proposals[_proposalId].aiReportHash == bytes32(0), "AI report already anchored");

        proposals[_proposalId].aiReportHash = _reportHash;
        emit AIReportAnchored(_proposalId, _reportHash);
    }

    /// @notice Get a proposal's details.
    function getProposal(uint256 _id) external view returns (Proposal memory) {
        return proposals[_id];
    }
}
