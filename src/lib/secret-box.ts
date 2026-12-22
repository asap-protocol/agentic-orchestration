import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto"

const IV_BYTES = 12
const TAG_BYTES = 16

/** shortcut: a new AUTH_SECRET makes old secrets unreadable, add a key version before you rotate it. */
function encryptionKey(): Buffer {
  const secret = process.env.AUTH_SECRET
  if (!secret) throw new Error("AUTH_SECRET is not set. It is required to encrypt connection keys")
  return Buffer.from(hkdfSync("sha256", secret, "", "connection-secrets", 32))
}

/** AES-256-GCM. The result is base64 of: nonce, authentication tag, encrypted text. */
export function encryptSecret(plain: string): string {
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64")
}

export function decryptSecret(box: string): string {
  const bytes = Buffer.from(box, "base64")
  const tag = bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES)
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), bytes.subarray(0, IV_BYTES), {
    authTagLength: TAG_BYTES,
  })
  decipher.setAuthTag(tag)
  const encrypted = bytes.subarray(IV_BYTES + TAG_BYTES)
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8")
}
