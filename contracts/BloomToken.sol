// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title BloomToken
/// @notice ERC-20 governance token for Bloom Protocol.
///         Minted when users donate MON to the Treasury.
///         1 MON = 100 BLM (configurable via mintRate).
contract BloomToken is ERC20, Ownable {
    uint256 public mintRate; // BLM per 1 MON (e.g. 100 = 1 MON → 100 BLM)

    event MintRateUpdated(uint256 oldRate, uint256 newRate);
    event Minted(address indexed to, uint256 monAmount, uint256 tokenAmount);

    constructor(uint256 _mintRate)
        ERC20("Bloom Governance Token", "BLM")
        Ownable(msg.sender)
    {
        require(_mintRate > 0, "Rate must be > 0");
        mintRate = _mintRate;
    }

    /// @notice Mint BLM tokens to a donor. Only callable by Treasury.
    function mint(address to, uint256 monAmount) external onlyOwner returns (uint256) {
        uint256 tokenAmount = monAmount * mintRate;
        _mint(to, tokenAmount);
        emit Minted(to, monAmount, tokenAmount);
        return tokenAmount;
    }

    /// @notice Update the mint rate. Only callable by owner.
    function setMintRate(uint256 _newRate) external onlyOwner {
        require(_newRate > 0, "Rate must be > 0");
        emit MintRateUpdated(mintRate, _newRate);
        mintRate = _newRate;
    }

    /// @notice Get voting power (1 BLM = 1 vote).
    function getVotes(address voter) external view returns (uint256) {
        return balanceOf(voter);
    }
}
