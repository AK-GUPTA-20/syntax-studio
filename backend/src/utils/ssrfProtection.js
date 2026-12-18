import { URL } from 'url';
import net from 'net';
import dns from 'dns';
import https from 'https';

const MAX_REMOTE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Fetches an HTTPS URL while pinning DNS lookup to the pre-validated IP address
 * (blocks DNS rebinding TOCTOU between SSRF check and socket connect).
 */
function fetchPinnedHttps(parsedUrl, resolvedAddress, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const family = net.isIPv6(resolvedAddress) ? 6 : 4;
    const req = https.request(
      parsedUrl,
      {
        method: 'GET',
        timeout: timeoutMs,
        headers: {
          Accept: 'image/png,image/jpeg,image/webp,image/gif,*/*;q=0.5',
        },
        lookup: (_hostname, options, cb) => {
          if (typeof options === 'function') {
            return options(null, resolvedAddress, family);
          }
          if (options?.all) {
            return cb(null, [{ address: resolvedAddress, family }]);
          }
          return cb(null, resolvedAddress, family);
        },
      },
      (res) => {
        const status = res.statusCode || 500;
        resolve({
          status,
          ok: status >= 200 && status < 300,
          headers: {
            get: (name) => res.headers[name.toLowerCase()] || null,
          },
          async arrayBuffer() {
            const chunks = [];
            let total = 0;
            for await (const chunk of res) {
              total += chunk.length;
              if (total > MAX_REMOTE_IMAGE_BYTES) {
                res.destroy();
                throw new Error(`Remote image exceeds maximum allowed size (${MAX_REMOTE_IMAGE_BYTES} bytes).`);
              }
              chunks.push(chunk);
            }
            const buf = Buffer.concat(chunks);
            return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
          },
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Remote image fetch timed out.'));
    });
    req.on('error', reject);
    req.end();
  });
}

async function readResponseWithByteLimit(response, maxBytes) {
  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error(`Remote image exceeds maximum allowed size (${maxBytes} bytes).`);
        }
        chunks.push(Buffer.from(value));
      }
    }
    return Buffer.concat(chunks);
  }

  const arrayBuf = await response.arrayBuffer();
  if (arrayBuf.byteLength > maxBytes) {
    throw new Error(`Remote image exceeds maximum allowed size (${maxBytes} bytes).`);
  }
  return Buffer.from(arrayBuf);
}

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

    const response =
      fetchImpl === fetch && ssrf.resolvedAddresses?.[0]
        ? await fetchPinnedHttps(ssrf.parsedUrl, ssrf.resolvedAddresses[0], 8000)
        : await fetchImpl(ssrf.parsedUrl.toString(), {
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

    const buffer = await readResponseWithByteLimit(response, maxBytes);

    return {
      buffer,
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

function parseIpv6ToBigInt(rawIp) {
  const withoutZone = rawIp.split('%')[0].toLowerCase();
  const hasIpv4Tail = withoutZone.includes('.');
  let ipStr = withoutZone;
  if (hasIpv4Tail) {
    const lastColon = ipStr.lastIndexOf(':');
    const ipv4Tail = ipStr.slice(lastColon + 1);
    if (!net.isIPv4(ipv4Tail)) return null;
    const octets = ipv4Tail.split('.').map((n) => parseInt(n, 10));
    const hiHex = ((octets[0] << 8) | octets[1]).toString(16);
    const loHex = ((octets[2] << 8) | octets[3]).toString(16);
    ipStr = `${ipStr.slice(0, lastColon + 1)}${hiHex}:${loHex}`;
  }

  const halves = ipStr.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  const groups = [...left, ...Array(missing).fill('0'), ...right];
  if (groups.length !== 8) return null;

  let value = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    value = (value << 16n) | BigInt(parseInt(g, 16));
  }
  return value;
}

function isIpv6InCidr(ipBigInt, baseBigInt, prefixLen) {
  const shift = BigInt(128 - prefixLen);
  return (ipBigInt >> shift) === (baseBigInt >> shift);
}

const RESERVED_IPV6_CIDRS = [
  ['::', 128],          // Unspecified
  ['::1', 128],         // Loopback
  ['::ffff:0:0', 96],   // IPv4-mapped (handled specially too)
  ['64:ff9b::', 96],    // NAT64
  ['64:ff9b:1::', 48],  // Local NAT64
  ['100::', 64],        // Discard-only
  ['2001::', 32],       // Teredo
  ['2001:2::', 48],     // Benchmarking
  ['2001:db8::', 32],   // Documentation
  ['2002::', 16],       // 6to4
  ['fc00::', 7],        // Unique local addresses (fc00::/7)
  ['fe80::', 10],       // Link-local (fe80::/10)
  ['fec0::', 10],       // Deprecated site-local (fec0::/10)
  ['ff00::', 8],        // Multicast
].map(([addr, prefix]) => ({
  base: parseIpv6ToBigInt(addr),
  prefix,
}));

function isPrivateOrReservedIpv6(ip) {
  const ipVal = parseIpv6ToBigInt(ip);
  if (ipVal === null) return true;

  // Check IPv4-mapped ::ffff:0:0/96 explicitly
  const mappedPrefix = parseIpv6ToBigInt('::ffff:0:0');
  if (mappedPrefix !== null && isIpv6InCidr(ipVal, mappedPrefix, 96)) {
    const low32 = ipVal & 0xffffffffn;
    const ipv4 = `${Number((low32 >> 24n) & 0xffn)}.${Number((low32 >> 16n) & 0xffn)}.${Number((low32 >> 8n) & 0xffn)}.${Number(low32 & 0xffn)}`;
    return isPrivateOrReservedIpv4(ipv4);
  }

  for (const cidr of RESERVED_IPV6_CIDRS) {
    if (cidr.base !== null && isIpv6InCidr(ipVal, cidr.base, cidr.prefix)) {
      return true;
    }
  }
  return false;
}
