const DEFAULT_ASAP_PROTOCOL_URL = "https://asap-protocol.vercel.app"

/** The browser loads this on every page, so it does not use zod, which is 63 KB. */
export function parseEnv({
  NEXT_PUBLIC_ASAP_PROTOCOL_URL: url,
}: Record<string, string | undefined>) {
  if (url && !URL.canParse(url)) {
    throw new Error(
      `Invalid environment variables: NEXT_PUBLIC_ASAP_PROTOCOL_URL is "${url}". ` +
        `It must be a URL, for example ${DEFAULT_ASAP_PROTOCOL_URL}.`,
    )
  }
  return { NEXT_PUBLIC_ASAP_PROTOCOL_URL: url || DEFAULT_ASAP_PROTOCOL_URL }
}
