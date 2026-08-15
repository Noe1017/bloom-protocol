// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Base64.sol";

/// @title BloomAward
/// @notice 金葵（Golden Bloom）—— 终极荣誉 NFT：
///         - 不售卖、不预售，仅由协议方授予
///         - 授予对象：对公益与社区做出卓越贡献的生态贡献者
///         - 限量 24 枚，对应二十四番花信风
contract BloomAward is ERC1155, Ownable {
    uint256 public constant TOKEN_ID = 1;
    uint256 public constant MAX_SUPPLY = 24;
    uint256 public totalAwarded;

    event Awarded(address indexed to, uint256 indexed tokenId);

    constructor() ERC1155("") Ownable(msg.sender) {}

    /// @notice 授予金葵：每位贡献者一枚，共 24 位
    function award(address _to) external onlyOwner {
        require(_to != address(0), "Invalid recipient");
        require(totalAwarded < MAX_SUPPLY, "All awarded");
        require(balanceOf(_to, TOKEN_ID) == 0, "Already awarded");
        totalAwarded++;
        _mint(_to, TOKEN_ID, 1, "");
        emit Awarded(_to, TOKEN_ID);
    }

    /// @notice 金葵元数据（on-chain data URI）
    ///         图：梵高《向日葵》(1888, National Gallery London)，公有领域
    function uri(uint256 _tokenId) public view override returns (string memory) {
        require(_tokenId == TOKEN_ID, "Invalid token");
        string memory json = string.concat(
            unicode'{"name":"金葵 Golden Bloom",',
            unicode'"description":"Bloom Protocol 终极荣誉 NFT：授予对公益与社区做出卓越贡献的生态贡献者。不可购买，仅由协议方授予。限量 24 枚，对应二十四番花信风。",',
            '"image":"https://upload.wikimedia.org/wikipedia/commons/f/fe/Vincent_van_Gogh_-_Sunflowers_%281888%2C_National_Gallery_London%29.jpg"',
            "}"
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }
}
