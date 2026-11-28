import { RESERVED_SLUGS } from "@/modules/websites/constants";

type ParsedAuthority = {
  hostname: string;
  authority: string;
};

export type ParsedHost =
  | { type: "platform" }
  | { type: "business"; slug: string };

function parseAuthority(value: string | null | undefined): ParsedAuthority | null {
  const input = value?.trim();
  if (!input || /[/?#@]/.test(input)) return null;

  try {
    const url = new URL(`http://${input}`);
    return {
      hostname: url.hostname.toLowerCase(),
      authority: url.host.toLowerCase(),
    };
  } catch {
    return null;
  }
}

function getBusinessSlug(subdomain: string): string | null {
  if (!subdomain || subdomain.includes(".") || RESERVED_SLUGS.has(subdomain)) {
    return null;
  }
  return subdomain;
}

function isLocalHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".localhost")
  );
}

export function parseHost(
  host: string | null | undefined,
  rootHost: string | null | undefined,
  isDevelopment: boolean
): ParsedHost | null {
  const parsedHost = parseAuthority(host);
  if (!parsedHost) return null;

  const parsedRootHost = parseAuthority(rootHost);
  const { hostname } = parsedHost;

  if (isLocalHost(hostname)) {
    if (!isDevelopment) return null;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return { type: "platform" };
    }

    const slug = getBusinessSlug(
      hostname.slice(0, -".localhost".length)
    );
    return slug ? { type: "business", slug } : null;
  }

  if (!parsedRootHost) return null;
  if (hostname === parsedRootHost.hostname) return { type: "platform" };
  if (!hostname.endsWith(`.${parsedRootHost.hostname}`)) return null;

  const slug = getBusinessSlug(
    hostname.slice(0, -`.${parsedRootHost.hostname}`.length)
  );
  return slug ? { type: "business", slug } : null;
}

export function getWwwRedirectHost(
  host: string | null | undefined,
  rootHost: string | null | undefined,
  isDevelopment: boolean
): string | null {
  const parsedHost = parseAuthority(host);
  const parsedRootHost = parseAuthority(rootHost);
  if (
    !parsedHost ||
    !parsedRootHost ||
    (isLocalHost(parsedRootHost.hostname) && !isDevelopment) ||
    parsedHost.hostname !== `www.${parsedRootHost.hostname}`
  ) {
    return null;
  }
  return parsedRootHost.authority;
}
