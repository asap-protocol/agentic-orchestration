import { lookup } from "node:dns/promises"
import { BlockList, isIPv6 } from "node:net"

/** IPv4 ranges that are private, local or reserved. */
const privateIpv4 = new BlockList()
for (const range of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "224.0.0.0/4",
  "240.0.0.0/4",
]) {
  const [network, prefix] = range.split("/") as [string, string]
  privateIpv4.addSubnet(network, Number(prefix))
}

/** Only 2000::/3 is public in IPv6. 2002::/16 and 2001::/32 can carry a private IPv4 address. */
const publicIpv6 = new BlockList()
publicIpv6.addSubnet("2000::", 3, "ipv6")
const tunneledIpv6 = new BlockList()
tunneledIpv6.addSubnet("2002::", 16, "ipv6")
tunneledIpv6.addSubnet("2001::", 32, "ipv6")

export function isPublicAddress(address: string): boolean {
  return isIPv6(address)
    ? publicIpv6.check(address, "ipv6") && !tunneledIpv6.check(address, "ipv6")
    : !privateIpv4.check(address)
}

/**
 * Throws if the server must not open this URL for a user. Outside production, local servers are
 * fine.
 *
 * shortcut: `fetch` looks the name up again, so a DNS answer that changes in between gets
 * through, connect to the checked address if this code runs next to private services.
 */
export async function assertPublicUrl(url: URL): Promise<void> {
  if (process.env.NODE_ENV !== "production") return
  if (url.protocol !== "https:") {
    throw new Error(`Expected an https:// address, got ${url.protocol}//${url.host}`)
  }
  const addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ""), { all: true }).catch(() => {
    throw new Error(`Could not find the server ${url.hostname}. Check the address`)
  })
  if (!addresses.every(({ address }) => isPublicAddress(address))) {
    throw new Error(`${url.hostname} is a private network address. Expected a public server`)
  }
}
