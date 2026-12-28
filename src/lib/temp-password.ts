import { randomInt } from "node:crypto";

// No look-alikes (0/O, 1/l/I), so it can be read out over the phone.
const SETS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "abcdefghijkmnpqrstuvwxyz"];

/** A random password like "Kp7m-Xw3r-Qh9t". */
export function generateTempPassword(): string {
  const group = () => SETS.map((set) => set[randomInt(set.length)]).join("");
  return [group(), group(), group()].join("-");
}
