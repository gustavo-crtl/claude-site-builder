// Baixa uma única página pública: só o HTML e os cabeçalhos, nada de imagens,
// scripts ou outras páginas. Sem dependências (node:http e node:https).
import http from "node:http";
import https from "node:https";
import { lookup as dnsLookup } from "node:dns";
import zlib from "node:zlib";
import { checkUrl, isPrivateAddress } from "./url-guard.mjs";

export const DEFAULTS = {
  timeoutMs: 15000,
  maxBytes: 2 * 1024 * 1024,
  maxRedirects: 5,
  userAgent: "site-builder/0.1 (Claude Code plugin; reads one public page)",
};

const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);

/**
 * Lookup que recusa IPs privados na hora da conexão. Conferir só antes
 * deixaria um domínio responder um IP público na checagem e um interno depois.
 */
export function guardedLookup(lookupImpl = dnsLookup) {
  return (hostname, options, callback) => {
    lookupImpl(hostname, { ...options, all: true }, (error, addresses) => {
      if (error) return callback(error);
      const list = Array.isArray(addresses) ? addresses : [{ address: addresses, family: options?.family || 4 }];
      const blocked = list.find((entry) => isPrivateAddress(entry.address));
      if (blocked) {
        return callback(new Error(`${hostname} points to a private address (${blocked.address}); not read.`));
      }
      if (options?.all) return callback(null, list);
      return callback(null, list[0].address, list[0].family);
    });
  };
}

/**
 * @param {string} rawUrl
 * @param {Partial<typeof DEFAULTS> & { allowPrivate?: boolean, lookup?: Function }} [options]
 *   allowPrivate existe só para os testes com servidor local.
 */
export async function fetchPage(rawUrl, options = {}) {
  const settings = { ...DEFAULTS, ...options };
  const deadline = Date.now() + settings.timeoutMs;
  const redirects = [];
  let url = settings.allowPrivate ? new URL(rawUrl) : checkUrl(rawUrl);
  const requestedUrl = url.href;

  for (;;) {
    const response = await requestOnce(url, settings, deadline);
    if (REDIRECT_CODES.has(response.status) && response.headers.location) {
      if (redirects.length >= settings.maxRedirects) {
        throw new Error(`Too many redirects (more than ${settings.maxRedirects}).`);
      }
      const next = new URL(response.headers.location, url);
      redirects.push({ status: response.status, from: url.href, to: next.href });
      url = settings.allowPrivate ? next : checkUrl(next.href);
      continue;
    }
    return {
      requestedUrl,
      finalUrl: url.href,
      status: response.status,
      headers: response.headers,
      redirects,
      contentType: response.headers["content-type"] || "",
      bytes: response.bytes,
      truncated: response.truncated,
      body: response.body,
    };
  }
}

function requestOnce(url, settings, deadline) {
  return new Promise((resolve, reject) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return reject(new Error(`Timed out after ${settings.timeoutMs / 1000} s.`));
    const client = url.protocol === "https:" ? https : http;
    const request = client.request(
      url,
      {
        method: "GET",
        headers: {
          "user-agent": settings.userAgent,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
          "accept-encoding": "gzip, deflate, br",
          "accept-language": "pt-BR,pt;q=0.9,en;q=0.8",
        },
        lookup: settings.allowPrivate ? settings.lookup : guardedLookup(settings.lookup),
      },
      (response) => {
        const headers = cleanHeaders(response.headers);
        const status = response.statusCode || 0;
        if (REDIRECT_CODES.has(status)) {
          response.resume();
          return resolve({ status, headers, bytes: 0, truncated: false, body: "" });
        }
        const stream = decoder(response, headers["content-encoding"]);
        const chunks = [];
        let bytes = 0;
        let truncated = false;
        stream.on("data", (chunk) => {
          if (truncated) return;
          const room = settings.maxBytes - bytes;
          if (chunk.length > room) {
            chunks.push(chunk.subarray(0, room));
            bytes += room;
            truncated = true;
            request.destroy();
            finish();
            return;
          }
          chunks.push(chunk);
          bytes += chunk.length;
        });
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve({ status, headers, bytes, truncated, body: Buffer.concat(chunks).toString("utf8") });
        };
        stream.on("end", finish);
        stream.on("error", (error) => {
          if (truncated) return;
          clearTimeout(timer);
          reject(error);
        });
      },
    );
    const timer = setTimeout(() => {
      request.destroy(new Error(`Timed out after ${settings.timeoutMs / 1000} s.`));
    }, remaining);
    request.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    request.end();
  });
}

function decoder(response, encoding = "") {
  const kind = encoding.toLowerCase().trim();
  if (kind === "gzip" || kind === "x-gzip") return response.pipe(zlib.createGunzip());
  if (kind === "deflate") return response.pipe(zlib.createInflate());
  if (kind === "br") return response.pipe(zlib.createBrotliDecompress());
  return response;
}

/**
 * Cabeçalhos em minúsculas. Cookies saem só com o nome: o valor pode ser uma sessão
 * e não serve para nada aqui.
 */
export function cleanHeaders(raw) {
  const headers = {};
  for (const [name, value] of Object.entries(raw || {})) {
    const key = name.toLowerCase();
    if (key === "set-cookie") {
      const list = Array.isArray(value) ? value : [value];
      headers[key] = list.map((cookie) => `${String(cookie).split("=")[0].trim()}=<hidden>`).join("; ");
    } else {
      headers[key] = Array.isArray(value) ? value.join(", ") : String(value);
    }
  }
  return headers;
}
