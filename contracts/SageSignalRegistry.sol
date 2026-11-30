// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title SageSignalRegistry
/// @author StockSage (Adimas / frozen008) — Base Stocks Maxxing Season, Agentic Stock Finance track
/// @notice On-chain research log for an autonomous agent that covers Coinbase
///         tokenized stocks (B20) on Base. RESEARCH ONLY:
///         - the agent publishes paper signals (direction + confidence + the
///           NAV/reference price it saw). It never trades, never holds user
///           funds, never takes custody, and never enables trading for anyone.
///         - anyone can follow/unfollow a ticker on-chain (free except gas)
///           to subscribe to that ticker's future signals.
///         Every signal is timestamped and priced, so anyone can verify the
///         agent's track record later against the public Tokenized Stocks API.
/// @dev Deliberately minimal: one write path for the agent, one for users.
///      No oracle dependency — the agent reads NAV off-chain from Base's
///      public, keyless Tokenized Stocks API and posts what it saw on-chain.
contract SageSignalRegistry {
    struct Signal {
        bytes32 ticker;       // e.g. bytes32("NVDAc")
        int8 direction;       // -2 strong sell, -1 sell, 0 neutral, 1 buy, 2 strong buy
        uint16 confidenceBps; // 0..10000 (5000 = 50%)
        uint64 navPriceUsd6;  // NAV/reference price at signal time, 6 decimals ($361.995 -> 361995000)
        uint64 timestamp;     // block.timestamp at publish time
        string rationale;     // <= 200 chars, human-readable reason
    }

    address public owner;
    address public agent;
    Signal[] public signals;

    mapping(bytes32 => uint256[]) private _signalsByTicker;
    mapping(address => mapping(bytes32 => bool)) public isFollowing;
    mapping(bytes32 => uint256) public followerCount;

    event SignalPublished(
        uint256 indexed id,
        bytes32 indexed ticker,
        int8 direction,
        uint16 confidenceBps,
        uint256 navPriceUsd6,
        uint64 timestamp
    );
    event Followed(address indexed user, bytes32 indexed ticker);
    event Unfollowed(address indexed user, bytes32 indexed ticker);
    event AgentChanged(address indexed oldAgent, address indexed newAgent);

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    modifier onlyAgent() {
        require(msg.sender == agent, "not agent");
        _;
    }

    constructor(address _agent) {
        require(_agent != address(0), "agent zero");
        owner = msg.sender;
        agent = _agent;
    }

    /// @notice Publish one research signal. Agent only.
    function publishSignal(
        bytes32 ticker,
        int8 direction,
        uint16 confidenceBps,
        uint64 navPriceUsd6,
        string calldata rationale
    ) external onlyAgent returns (uint256 id) {
        require(ticker != bytes32(0), "ticker empty");
        require(direction >= -2 && direction <= 2, "direction range");
        require(confidenceBps <= 10000, "confidence range");
        require(bytes(rationale).length <= 200, "rationale too long");
        id = signals.length;
        signals.push(
            Signal({
                ticker: ticker,
                direction: direction,
                confidenceBps: confidenceBps,
                navPriceUsd6: navPriceUsd6,
                timestamp: uint64(block.timestamp),
                rationale: rationale
            })
        );
        _signalsByTicker[ticker].push(id);
        emit SignalPublished(id, ticker, direction, confidenceBps, navPriceUsd6, uint64(block.timestamp));
    }

    /// @notice Follow a ticker to subscribe to its future signals. Anyone.
    function follow(bytes32 ticker) external {
        require(ticker != bytes32(0), "ticker empty");
        require(!isFollowing[msg.sender][ticker], "already following");
        isFollowing[msg.sender][ticker] = true;
        followerCount[ticker] += 1;
        emit Followed(msg.sender, ticker);
    }

    /// @notice Unfollow a ticker.
    function unfollow(bytes32 ticker) external {
        require(isFollowing[msg.sender][ticker], "not following");
        isFollowing[msg.sender][ticker] = false;
        followerCount[ticker] -= 1;
        emit Unfollowed(msg.sender, ticker);
    }

    /// @notice Rotate the agent key (e.g. key rotation). Owner only.
    function setAgent(address _agent) external onlyOwner {
        require(_agent != address(0), "agent zero");
        emit AgentChanged(agent, _agent);
        agent = _agent;
    }

    function signalCount() external view returns (uint256) {
        return signals.length;
    }

    function getSignal(uint256 id) external view returns (Signal memory) {
        require(id < signals.length, "no such signal");
        return signals[id];
    }

    function signalsOfTicker(bytes32 ticker) external view returns (uint256[] memory) {
        return _signalsByTicker[ticker];
    }

    /// @notice Latest signal id for a ticker, or type(uint256).max if none.
    function latestSignalOf(bytes32 ticker) external view returns (uint256) {
        uint256[] storage ids = _signalsByTicker[ticker];
        if (ids.length == 0) return type(uint256).max;
        return ids[ids.length - 1];
    }
}
