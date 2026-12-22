import { createHash } from "node:crypto"

const URL_NAMESPACE = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex")

/**
 * UUID v5 of a GitHub account. Auth.js gives a user a new random id on every sign-in,
 * so rows that belong to a user need this one.
 *
 * @example
 * userIdFromGitHubAccount("583231") // same UUID on every call
 */
export function userIdFromGitHubAccount(accountId: string): string {
  const bytes = createHash("sha1")
    .update(URL_NAMESPACE)
    .update(`https://api.github.com/user/${accountId}`)
    .digest()
    .subarray(0, 16)
  bytes[6] = (bytes[6] & 0x0f) | 0x50
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.toString("hex")
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-")
}
