import { parseContractError } from "../backend/src/errors.js";

const err1 = { message: "VM Exception while processing transaction: reverted with custom error 'Unauthorized()'", data: "0x82b42900" };
const err2 = { message: "VM Exception while processing transaction: reverted with custom error 'InvalidState(3, 0)'", data: "0x77e5c5f200000000000000000000000000000000000000000000000000000000000000030000000000000000000000000000000000000000000000000000000000000000" };
const err3 = { message: "execution reverted: custom error NotDesignatedRecipient(0x123..., 0x456...)" };

console.log("ERR 1:", parseContractError(err1));
console.log("ERR 2:", parseContractError(err2));
console.log("ERR 3:", parseContractError(err3));
