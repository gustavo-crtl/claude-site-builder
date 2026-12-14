// Decide se um endereço pode ser lido. O plugin só lê páginas públicas:
// nada de localhost, rede interna ou serviços de metadados da nuvem.
import { isIP } from "node:net";

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home", ".corp"];

/**
 * Lê e confere a URL que a pessoa mandou.
 * Aceita "exemplo.com.br" sem esquema (vira https://).
 * @param {string} raw
 * @returns {URL}
 */
export function checkUrl(raw) {
  const text = String(raw || "").trim();
  if (!text) throw new Error("Empty address.");
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  let url;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error(`Not a valid address: ${text}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`Only http and https pages can be read (got ${url.protocol}).`);
  }
  if (url.username || url.password) {
    throw new Error("Addresses with a user name or password are not read.");
  }
  const host = hostnameOf(url);
  if (host === "localhost" || BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    throw new Error(`Local addresses are not read: ${host}`);
  }
  if (isIP(host) && isPrivateAddress(host)) {
    throw new Error(`Private or local IP addresses are not read: ${host}`);
  }
  if (!isIP(host) && !host.includes(".")) {
    throw new Error(`Not a public address: ${host}`);
  }
  return url;
}

/** Hostname sem colchetes do IPv6. */
export function hostnameOf(url) {
  return url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
}

/**
 * true para endereços que não são da internet pública: loopback, redes privadas,
 * link-local (inclui 169.254.169.254, os metadados da nuvem), CGNAT, multicast e reservados.
 * @param {string} address
 */
export function isPrivateAddress(address) {
  const kind = isIP(address);
  if (kind === 4) return isPrivateIPv4(address);
  if (kind === 6) return isPrivateIPv6(address);
  return true;
}

function isPrivateIPv4(address) {
  const [a, b] = address.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isPrivateIPv6(address) {
  const lower = address.toLowerCase();
  if (lower === "::" || lower === "::1") return true;
  // IPv4 dentro do IPv6 (::ffff:10.0.0.1)
  const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIPv4(mapped[1]);
  // A classe URL reescreve ::ffff:10.0.0.1 como ::ffff:a00:1.
  const mappedHex = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const high = parseInt(mappedHex[1], 16);
    const low = parseInt(mappedHex[2], 16);
    return isPrivateIPv4(`${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`);
  }
  const first = parseInt(lower.split(":")[0] || "0", 16);
  return (
    (first & 0xfe00) === 0xfc00 || // fc00::/7, rede privada
    (first & 0xffc0) === 0xfe80 || // fe80::/10, link-local
    (first & 0xff00) === 0xff00 // multicast
  );
}
