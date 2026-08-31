// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice Protocol-enforced custody lifecycle for off-chain forensic evidence.
contract CatenyxEvidenceCustody {
    enum EvidenceState { REGISTERED, IN_CUSTODY, TRANSFER_REQUESTED, RECEIVED, UNDER_ANALYSIS, ANALYSIS_COMPLETE, ARCHIVED }
    enum Role { INVESTIGATOR, FORENSIC_LAB, FORENSIC_ANALYST, AUDITOR }

    struct Evidence {
        bytes32 id;
        string caseId;
        bytes32 evidenceHash;
        string evidenceType;
        EvidenceState state;
        address currentCustodian;
        uint256 registeredAt;
        bool exists;
        uint256 pendingTransferId;
    }

    struct Transfer {
        uint256 id;
        bytes32 evidenceId;
        address sender;
        address recipient;
        uint256 requestedAt;
        uint256 acceptedAt;
        bool accepted;
    }

    error Unauthorized();
    error EvidenceNotFound(bytes32 evidenceId);
    error EvidenceAlreadyExists(bytes32 evidenceId);
    error InvalidState(EvidenceState expected, EvidenceState actual);
    error InvalidRecipient(address recipient);
    error InvalidCustodian(address custodian);
    error InvalidHash();
    error TransferNotFound(uint256 transferId);
    error TransferAlreadyAccepted(uint256 transferId);
    error TransferAlreadyPending(bytes32 evidenceId);
    error NotDesignatedRecipient(address caller, address recipient);
    error NotDesignatedInitialCustodian(address caller, address designatedCustodian);

    address public immutable administrator;
    mapping(address => mapping(Role => bool)) private roles;
    mapping(bytes32 => Evidence) private evidenceById;
    mapping(uint256 => Transfer) private transfers;
    uint256 public nextTransferId = 1;

    event ParticipantRoleUpdated(address indexed participant, Role indexed role, bool enabled);
    event EvidenceRegistered(bytes32 indexed evidenceId, string caseId, bytes32 evidenceHash, string evidenceType, address indexed initialCustodian, uint256 timestamp);
    event StateTransition(bytes32 indexed evidenceId, EvidenceState indexed fromState, EvidenceState indexed toState, address actor, uint256 timestamp);
    event TransferRequested(uint256 indexed transferId, bytes32 indexed evidenceId, address indexed sender, address recipient, uint256 timestamp);
    event TransferAccepted(uint256 indexed transferId, bytes32 indexed evidenceId, address indexed recipient, uint256 timestamp);
    event AnalysisStarted(bytes32 indexed evidenceId, address indexed analyst, uint256 timestamp);
    event AnalysisCompleted(bytes32 indexed evidenceId, address indexed analyst, uint256 timestamp);
    event EvidenceArchived(bytes32 indexed evidenceId, address indexed custodian, uint256 timestamp);

    constructor() { administrator = msg.sender; }

    modifier onlyAdministrator() { if (msg.sender != administrator) revert Unauthorized(); _; }
    modifier evidenceExists(bytes32 evidenceId) { if (!evidenceById[evidenceId].exists) revert EvidenceNotFound(evidenceId); _; }

    function setParticipantRole(address participant, Role role, bool enabled) external onlyAdministrator {
        if (participant == address(0)) revert InvalidRecipient(participant);
        roles[participant][role] = enabled;
        emit ParticipantRoleUpdated(participant, role, enabled);
    }

    function hasRole(address participant, Role role) external view returns (bool) { return roles[participant][role]; }

    function registerEvidence(bytes32 evidenceId, string calldata caseId, bytes32 evidenceHash, string calldata evidenceType, address initialCustodian) external {
        if (!roles[msg.sender][Role.INVESTIGATOR]) revert Unauthorized();
        if (evidenceById[evidenceId].exists) revert EvidenceAlreadyExists(evidenceId);
        if (evidenceHash == bytes32(0)) revert InvalidHash();
        if (!isCustodyParticipant(initialCustodian)) revert InvalidCustodian(initialCustodian);
        evidenceById[evidenceId] = Evidence(evidenceId, caseId, evidenceHash, evidenceType, EvidenceState.REGISTERED, initialCustodian, block.timestamp, true, 0);
        emit EvidenceRegistered(evidenceId, caseId, evidenceHash, evidenceType, initialCustodian, block.timestamp);
    }

    function assignInitialCustody(bytes32 evidenceId) external evidenceExists(evidenceId) {
        Evidence storage item = evidenceById[evidenceId];
        if (item.state != EvidenceState.REGISTERED) revert InvalidState(EvidenceState.REGISTERED, item.state);
        if (msg.sender != item.currentCustodian || !isCustodyParticipant(msg.sender)) {
            revert NotDesignatedInitialCustodian(msg.sender, item.currentCustodian);
        }
        _transition(item, EvidenceState.IN_CUSTODY);
    }

    function requestTransfer(bytes32 evidenceId, address recipient) external evidenceExists(evidenceId) {
        Evidence storage item = evidenceById[evidenceId];
        // IN_CUSTODY: first hop (e.g. Investigator → Lab). RECEIVED: onward hop (e.g. Lab → Analyst).
        if (item.state != EvidenceState.IN_CUSTODY && item.state != EvidenceState.RECEIVED) {
            revert InvalidState(EvidenceState.IN_CUSTODY, item.state);
        }
        if (msg.sender != item.currentCustodian) revert Unauthorized();
        if (!isCustodyParticipant(recipient) || recipient == msg.sender) revert InvalidRecipient(recipient);
        if (item.pendingTransferId != 0) revert TransferAlreadyPending(evidenceId);
        uint256 transferId = nextTransferId++;
        transfers[transferId] = Transfer(transferId, evidenceId, msg.sender, recipient, block.timestamp, 0, false);
        item.pendingTransferId = transferId;
        _transition(item, EvidenceState.TRANSFER_REQUESTED);
        emit TransferRequested(transferId, evidenceId, msg.sender, recipient, block.timestamp);
    }

    function acceptTransfer(uint256 transferId) external {
        Transfer storage transfer = transfers[transferId];
        if (transfer.id == 0) revert TransferNotFound(transferId);
        if (transfer.accepted) revert TransferAlreadyAccepted(transferId);
        if (msg.sender != transfer.recipient) revert NotDesignatedRecipient(msg.sender, transfer.recipient);
        Evidence storage item = evidenceById[transfer.evidenceId];
        if (item.state != EvidenceState.TRANSFER_REQUESTED) revert InvalidState(EvidenceState.TRANSFER_REQUESTED, item.state);
        transfer.accepted = true;
        transfer.acceptedAt = block.timestamp;
        item.currentCustodian = msg.sender;
        item.pendingTransferId = 0;
        _transition(item, EvidenceState.RECEIVED);
        emit TransferAccepted(transferId, transfer.evidenceId, msg.sender, block.timestamp);
    }

    function beginAnalysis(bytes32 evidenceId) external evidenceExists(evidenceId) {
        Evidence storage item = evidenceById[evidenceId];
        if (item.state != EvidenceState.RECEIVED) revert InvalidState(EvidenceState.RECEIVED, item.state);
        if (!roles[msg.sender][Role.FORENSIC_ANALYST] || msg.sender != item.currentCustodian) revert Unauthorized();
        _transition(item, EvidenceState.UNDER_ANALYSIS);
        emit AnalysisStarted(evidenceId, msg.sender, block.timestamp);
    }

    function completeAnalysis(bytes32 evidenceId) external evidenceExists(evidenceId) {
        Evidence storage item = evidenceById[evidenceId];
        if (item.state != EvidenceState.UNDER_ANALYSIS) revert InvalidState(EvidenceState.UNDER_ANALYSIS, item.state);
        if (!roles[msg.sender][Role.FORENSIC_ANALYST] || msg.sender != item.currentCustodian) revert Unauthorized();
        _transition(item, EvidenceState.ANALYSIS_COMPLETE);
        emit AnalysisCompleted(evidenceId, msg.sender, block.timestamp);
    }

    function archiveEvidence(bytes32 evidenceId) external evidenceExists(evidenceId) {
        Evidence storage item = evidenceById[evidenceId];
        if (item.state != EvidenceState.ANALYSIS_COMPLETE) revert InvalidState(EvidenceState.ANALYSIS_COMPLETE, item.state);
        if (msg.sender != item.currentCustodian || !isCustodyParticipant(msg.sender)) revert Unauthorized();
        _transition(item, EvidenceState.ARCHIVED);
        emit EvidenceArchived(evidenceId, msg.sender, block.timestamp);
    }

    function verifyIntegrity(bytes32 evidenceId, bytes32 suppliedHash) external view evidenceExists(evidenceId) returns (bool) { return evidenceById[evidenceId].evidenceHash == suppliedHash; }
    function getEvidence(bytes32 evidenceId) external view evidenceExists(evidenceId) returns (Evidence memory) { return evidenceById[evidenceId]; }
    function getTransfer(uint256 transferId) external view returns (Transfer memory) { if (transfers[transferId].id == 0) revert TransferNotFound(transferId); return transfers[transferId]; }

    function isCustodyParticipant(address participant) public view returns (bool) {
        return participant != address(0) && (roles[participant][Role.INVESTIGATOR] || roles[participant][Role.FORENSIC_LAB] || roles[participant][Role.FORENSIC_ANALYST]);
    }

    function _transition(Evidence storage item, EvidenceState nextState) private {
        EvidenceState previous = item.state;
        item.state = nextState;
        emit StateTransition(item.id, previous, nextState, msg.sender, block.timestamp);
    }
}
