import { URL } from 'url';
import net from 'net';
import dns from 'dns';

const MAX_REMOTE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Synchronous syntactic validation against SSRF targets.
 * Blocks private IP ranges, CGNAT, cloud metadata services, loopback interfaces,
 * embedded credentials, non-443 ports, and non-HTTPS schemes.
 */
export function validateUrlForSsrf(urlString) {
  if (!urlString || typeof urlString !== 'string') {
    return { isSafe: false, reason: 'URL must be a non-empty string.' };
  }

  let parsed;
  try {
    parsed = new URL(urlString.trim());
  } catch {
    return { isSafe: false, reason: 'Malformed URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { isSafe: false, reason: `Disallowed protocol '${parsed.protocol}'. Only HTTPS is permitted.` };
  }

  if (parsed.username || parsed.password) {
    return { isSafe: false, reason: 'Embedded URL credentials are prohibited.' };
  }

  if (parsed.port && parsed.port !== '443') {
    return { isSafe: false, reason: `Custom TCP port '${parsed.port}' is prohibited.` };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.lan') ||
    hostname.endsWith('.arpa')
  ) {
    return { isSafe: false, reason: 'Local and internal hostnames are prohibited.' };
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    return { isSafe: false, reason: 'Target IP address is in a private, loopback, or reserved range.' };
  }

  const blockedHostnames = [
    'metadata.google.internal',
    'metadata.goog',
    '169.254.169.254',
    'instance-data',
    'metadata',
  ];
  if (blockedHostnames.includes(hostname)) {
    return { isSafe: false, reason: 'Cloud metadata service access prohibited.' };
  }

  return { isSafe: true, parsedUrl: parsed };
}

/**
 * Resolves hostname DNS records (A/AAAA) and blocks hostnames resolving to internal/private IPs
 * (prevents DNS rebinding and internal alias SSRF).
 */
export async function resolveAndValidateUrlForSsrf(urlString, lookupFn = dns.promises.lookup) {
  const initial = validateUrlForSsrf(urlString);
  if (!initial.isSafe) {
    return initial;
  }

  const hostname = initial.parsedUrl.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (net.isIP(hostname)) {
    return { ...initial, resolvedAddresses: [hostname] };
  }

  try {
    const records = await lookupFn(hostname, { all: true, verbatim: true });
    if (!Array.isArray(records) || records.length === 0) {
      return { isSafe: false, reason: 'DNS resolution returned no addresses.' };
    }

    const resolvedAddresses = [];
    for (const rec of records) {
      const addr = rec?.address;
      if (!addr || isPrivateOrReservedIp(addr)) {
        return {
          isSafe: false,
          reason: `DNS resolved '${hostname}' to a prohibited private or reserved IP address.`,
        };
      }
      resolvedAddresses.push(addr);
    }

    return { ...initial, resolvedAddresses };
  } catch {
    return { isSafe: false, reason: 'Failed to safely resolve target hostname via DNS.' };
  }
}

/**
 * Safely fetches a remote image over HTTPS with manual redirect inspection (each hop
 * re-validated via DNS+IP SSRF checks) and strict binary size bounds.
 */
export async function safeFetchRemoteImage(
  urlString,
  { maxRedirects = 2, maxBytes = MAX_REMOTE_IMAGE_BYTES, fetchImpl = fetch, lookupFn = dns.promises.lookup } = {}
) {
  let currentUrl = urlString;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const ssrf = await resolveAndValidateUrlForSsrf(currentUrl, lookupFn);
    if (!ssrf.isSafe) {
      const err = new Error(ssrf.reason);
      err.isSsrfBlocked = true;
      err.blockedUrl = currentUrl;
      throw err;
    }

    const response = await fetchImpl(ssrf.parsedUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: 'image/png,image/jpeg,image/webp,image/gif,*/*;q=0.5',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers?.get?.('location') || response.headers?.location;
      if (!location) {
        throw new Error('Remote redirect lacked a Location header.');
      }
      if (hop >= maxRedirects) {
        const err = new Error('Too many redirects on remote image URL.');
        err.isSsrfBlocked = true;
        err.blockedUrl = currentUrl;
        throw err;
      }
      currentUrl = new URL(location, ssrf.parsedUrl).toString();
      continue;
    }

    if (!response.ok) {
      throw new Error(`Remote image fetch returned HTTP ${response.status}.`);
    }

    const declaredLength = parseInt(response.headers?.get?.('content-length') || '0', 10);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new Error(`Remote image exceeds maximum allowed size (${maxBytes} bytes).`);
    }

    const arrayBuf = await response.arrayBuffer();
    if (arrayBuf.byteLength > maxBytes) {
      throw new Error(`Remote image exceeds maximum allowed size (${maxBytes} bytes).`);
    }

    return {
      buffer: Buffer.from(arrayBuf),
      finalUrl: ssrf.parsedUrl.toString(),
    };
  }

  throw new Error('Exceeded allowed redirects for remote image.');
}

export function isPrivateOrReservedIp(ip) {
  const cleaned = String(ip || '').trim().toLowerCase();
  if (net.isIPv4(cleaned)) return isPrivateOrReservedIpv4(cleaned);
  if (net.isIPv6(cleaned)) return isPrivateOrReservedIpv6(cleaned);
  return true;
}

function isPrivateOrReservedIpv4(ip) {
  const parts = ip.split('.').map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((p) => !Number.isFinite(p))) return true;

  if (parts[0] === 0) return true; // 0.0.0.0/8
  if (parts[0] === 10) return true; // 10.0.0.0/8
  if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true; // 100.64.0.0/10 CGNAT
  if (parts[0] === 127) return true; // 127.0.0.0/8 Loopback
  if (parts[0] === 169 && parts[1] === 254) return true; // 169.254.0.0/16 Link-local / Metadata
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true; // 172.16.0.0/12
  if (parts[0] === 192 && parts[1] === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (parts[0] === 192 && parts[1] === 168) return true; // 192.168.0.0/16
  if (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19)) return true; // Benchmarking
  if (parts[0] === 198 && parts[1] === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (parts[0] === 203 && parts[1] === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (parts[0] >= 224) return true; // Multicast & Reserved

  return false;
}

function isPrivateOrReservedIpv6(ip) {
  const normalized = ip.toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('fe80:') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
    return true;
  }
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;

  if (normalized.includes('::ffff:')) {
    const suffix = normalized.split('::ffff:')[1];
    if (net.isIPv4(suffix)) {
      return isPrivateOrReservedIpv4(suffix);
    }
    const hexMatch = suffix.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrReservedIpv4(ipv4);
    }
  }
  return false;
}
