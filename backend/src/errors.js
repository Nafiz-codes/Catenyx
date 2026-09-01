import { ethers } from "ethers";
import { CONTRACT_ABI, EVIDENCE_STATES, IDENTITIES } from "./config.js";

const iface = new ethers.Interface(CONTRACT_ABI);

function formatAddress(addr) {
  if (!addr) return "";
  const found = IDENTITIES.find(i => i.address?.toLowerCase() === String(addr).toLowerCase());
  return found ? `${found.name} (${found.address.slice(0, 6)}…)` : `${String(addr).slice(0, 6)}…${String(addr).slice(-4)}`;
}

/**
 * Parse a contract revert error and return structured info.
 * @param {Error} error - The error from a failed transaction or call
 * @returns {{ errorName: string, message: string, rule: string, raw: string }}
 */
export function parseContractError(error) {
  const errorStr = error.message || String(error);
  let parsedErrorName = null;
  let parsedArgs = [];

  // Layer 1: Ethers Interface parsing via raw data
  const rawData = extractRevertData(error);
  if (rawData) {
    try {
      const decoded = iface.parseError(rawData);
      if (decoded) {
        parsedErrorName = decoded.name;
        parsedArgs = decoded.args ? Array.from(decoded.args) : [];
      }
    } catch (_) {
      /* ignore decoding failure, fallback to regex */
    }
  }

  // Layer 2: Ethers v6 error object properties
  if (!parsedErrorName) {
    if (error.errorName) parsedErrorName = error.errorName;
    else if (error.revert?.name) parsedErrorName = error.revert.name;
    else if (error.info?.errorName) parsedErrorName = error.info.errorName;
  }

  // Layer 3: Regex pattern matching on error string
  if (!parsedErrorName) {
    const customErrRegex = /custom error '([A-Za-z0-9_]+)(\(([^)]*)\))?'/;
    const match = errorStr.match(customErrRegex);
    if (match) {
      parsedErrorName = match[1];
      if (match[3]) {
        parsedArgs = match[3].split(',').map(s => s.trim());
      }
    }
  }

  // Layer 4: Fallback search for known contract custom error names in string
  if (!parsedErrorName) {
    const knownErrors = [
      "Unauthorized",
      "InvalidState",
      "NotDesignatedInitialCustodian",
      "NotDesignatedRecipient",
      "InvalidRecipient",
      "InvalidCustodian",
      "TransferAlreadyPending",
      "TransferAlreadyAccepted",
      "TransferAlreadyCancelled",
      "TransferNotFound",
      "EvidenceAlreadyExists",
      "EvidenceNotFound",
      "InvalidHash",
    ];
    for (const name of knownErrors) {
      if (errorStr.includes(name)) {
        parsedErrorName = name;
        break;
      }
    }
  }

  if (parsedErrorName) {
    return buildStructuredError(parsedErrorName, parsedArgs, errorStr);
  }

  // Fallback for non-contract errors (network, fee, etc.)
  return {
    errorName: "ProtocolViolation",
    message: "Operation rejected by protocol layer. " + (error.shortMessage || errorStr.slice(0, 120)),
    rule: "All custody actions must satisfy smart-contract state, identity, and role constraints.",
    raw: errorStr,
  };
}

/** Extract hex revert data string from various nested Ethers error structures. */
function extractRevertData(error) {
  if (typeof error.data === "string" && error.data.startsWith("0x") && error.data.length >= 10) {
    return error.data;
  }
  if (error.error && typeof error.error.data === "string" && error.error.data.startsWith("0x")) {
    return error.error.data;
  }
  if (error.info && typeof error.info.data === "string" && error.info.data.startsWith("0x")) {
    return error.info.data;
  }
  if (error.transaction && typeof error.transaction.data === "string" && error.transaction.data.startsWith("0x")) {
    return error.transaction.data;
  }
  // Try regex search for hex revert data in message
  const hexMatch = (error.message || String(error)).match(/0x[a-fA-F0-9]{8,}/);
  if (hexMatch) return hexMatch[0];
  return null;
}

/** Construct human-readable message and protocol rule for a decoded error. */
function buildStructuredError(errorName, args, errorStr) {
  switch (errorName) {
    case "Unauthorized":
      return {
        errorName: "Unauthorized",
        message: "Operation rejected by protocol authorization check. The active participant does not hold the required role or is not the current custodian.",
        rule: "Only the current custodian may initiate custody transfers or state transitions. Forensic analysis actions require FORENSIC_ANALYST role AND current custody. (Security Model §3, T1)",
        raw: errorStr,
      };

    case "InvalidState": {
      let expectedStr = "";
      let actualStr = "";
      if (args && args.length >= 2) {
        const expectedIdx = Number(args[0]);
        const actualIdx = Number(args[1]);
        expectedStr = EVIDENCE_STATES[expectedIdx] || `State #${expectedIdx}`;
        actualStr = EVIDENCE_STATES[actualIdx] || `State #${actualIdx}`;
      }

      const stateDetails = actualStr && expectedStr ? ` (Current State: ${actualStr}, Required State: ${expectedStr})` : "";

      return {
        errorName: "InvalidState",
        message: `This operation is not permitted in the evidence's current lifecycle state${stateDetails}.`,
        rule: "Evidence must follow the strict protocol lifecycle: REGISTERED → IN_CUSTODY → TRANSFER_REQUESTED → RECEIVED → UNDER_ANALYSIS → ANALYSIS_COMPLETE → ARCHIVED. (State Machine §3)",
        raw: errorStr,
      };
    }

    case "NotDesignatedInitialCustodian": {
      const callerStr = args[0] ? formatAddress(args[0]) : "";
      const custodianStr = args[1] ? formatAddress(args[1]) : "";
      return {
        errorName: "NotDesignatedInitialCustodian",
        message: `Only the designated initial custodian${custodianStr ? ` (${custodianStr})` : ''} can activate custody.${callerStr ? ` Caller ${callerStr} is not authorized.` : ''}`,
        rule: "Only the participant designated as initial custodian during registration may execute assignInitialCustody(). (State Machine §5, Rule 1)",
        raw: errorStr,
      };
    }

    case "NotDesignatedRecipient": {
      const callerStr = args[0] ? formatAddress(args[0]) : "";
      const recipientStr = args[1] ? formatAddress(args[1]) : "";
      return {
        errorName: "NotDesignatedRecipient",
        message: `Only the designated recipient${recipientStr ? ` (${recipientStr})` : ''} can accept this transfer request.${callerStr ? ` Caller ${callerStr} is not authorized.` : ''}`,
        rule: "A transfer can only be accepted by the recipient designated in the transfer request. (State Machine §5, Rule 3)",
        raw: errorStr,
      };
    }

    case "InvalidRecipient": {
      const recipientStr = args[0] ? formatAddress(args[0]) : "";
      return {
        errorName: "InvalidRecipient",
        message: `The selected recipient address${recipientStr ? ` (${recipientStr})` : ''} is not an authorized custody participant.`,
        rule: "Transfer recipients must be registered custody participants with an authorized role. (State Machine §5, Rule 2)",
        raw: errorStr,
      };
    }

    case "InvalidCustodian": {
      const custodianStr = args[0] ? formatAddress(args[0]) : "";
      return {
        errorName: "InvalidCustodian",
        message: `The specified initial custodian${custodianStr ? ` (${custodianStr})` : ''} is not an authorized custody participant.`,
        rule: "Custody participants must hold INVESTIGATOR, FORENSIC_LAB, or FORENSIC_ANALYST role. (PRD §5)",
        raw: errorStr,
      };
    }

    case "TransferAlreadyPending":
      return {
        errorName: "TransferAlreadyPending",
        message: "A custody transfer is already pending for this evidence item.",
        rule: "An evidence item cannot have multiple concurrent pending transfer requests. (State Machine §6)",
        raw: errorStr,
      };

    case "TransferAlreadyAccepted":
      return {
        errorName: "TransferAlreadyAccepted",
        message: "This transfer request has already been accepted.",
        rule: "A transfer that has been accepted cannot be accepted or cancelled. (State Machine §6)",
        raw: errorStr,
      };

    case "TransferAlreadyCancelled":
      return {
        errorName: "TransferAlreadyCancelled",
        message: "This transfer request has already been cancelled.",
        rule: "A cancelled pending transfer cannot be accepted or cancelled again. Custody remains with the current custodian.",
        raw: errorStr,
      };

    case "TransferNotFound":
      return {
        errorName: "TransferNotFound",
        message: "No transfer record found on-chain with the specified ID.",
        rule: "Transfers must exist on-chain before acceptance can occur.",
        raw: errorStr,
      };

    case "EvidenceAlreadyExists":
      return {
        errorName: "EvidenceAlreadyExists",
        message: "Evidence with this ID has already been registered on-chain.",
        rule: "Evidence IDs must be unique across the protocol.",
        raw: errorStr,
      };

    case "EvidenceNotFound":
      return {
        errorName: "EvidenceNotFound",
        message: "No evidence record found on-chain with the specified ID.",
        rule: "The evidence must be registered on-chain before lifecycle operations can occur.",
        raw: errorStr,
      };

    case "InvalidHash":
      return {
        errorName: "InvalidHash",
        message: "The evidence SHA-256 fingerprint cannot be empty.",
        rule: "Evidence registration requires a valid 32-byte cryptographic hash. (PRD §6, F1)",
        raw: errorStr,
      };

    default:
      return {
        errorName: errorName,
        message: `Protocol error (${errorName}) occurred during execution.`,
        rule: "All operations must satisfy smart contract state machine and role constraints.",
        raw: errorStr,
      };
  }
}
