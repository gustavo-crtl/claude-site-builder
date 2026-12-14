// Junta o HTML e os cabeçalhos num relatório para a skill: o que a página é,
// as tecnologias visíveis e a prova de cada uma. Não guarda o HTML inteiro.
import { parseHtml } from "./html.mjs";
import { detect } from "./detect.mjs";

export const TOOL = "site-builder";
export const TOOL_VERSION = "0.1.0";

/**
 * @param {{ html: string, headers?: Record<string,string>, url?: string|null, status?: number|null,
 *           redirects?: object[], bytes?: number, truncated?: boolean, contentType?: string,
 *           requestedUrl?: string|null, source?: "fetch"|"file", now?: Date }} input
 */
export function analyzePage(input) {
  const headers = lowerKeys(input.headers || {});
  const contentType = input.contentType ?? headers["content-type"] ?? "";
  const warnings = [];
  const isHtml = !contentType || /html|xml/i.test(contentType);
  if (!isHtml) warnings.push(`The address answered ${contentType}, not an HTML page; nothing was analyzed.`);
  if (input.status && input.status >= 400) warnings.push(`The page answered HTTP ${input.status}; what was read may be an error page.`);
  if (input.truncated) warnings.push("The page is larger than 2 MB; only the first 2 MB were read.");

  const page = parseHtml(isHtml ? input.html : "", input.url || undefined);
  const detections = detect(page, headers);

  // Página curta pode ser só um site pequeno; sem nenhum título e com script,
  // o conteúdo quase sempre é montado no navegador.
  if (isHtml && page.text.length < 200 && page.headings.length === 0 && page.scripts.some((script) => script.src)) {
    warnings.push("Very little text in the HTML: the page is probably built in the browser by JavaScript, so sections and links may be missing from this read.");
  }
  if (!detections.hosting.length) warnings.push("Hosting not identified from the headers.");

  return {
    tool: TOOL,
    toolVersion: TOOL_VERSION,
    readAt: (input.now || new Date()).toISOString(),
    source: input.source || "file",
    requestedUrl: input.requestedUrl ?? input.url ?? null,
    finalUrl: input.url ?? null,
    status: input.status ?? null,
    redirects: input.redirects || [],
    contentType,
    bytes: input.bytes ?? Buffer.byteLength(input.html || "", "utf8"),
    truncated: Boolean(input.truncated),
    page: {
      title: page.title,
      description: page.description,
      language: page.language,
      generator: page.generator,
      headings: page.headings,
      counts: {
        links: page.links.length,
        internalLinks: countInternal(page.links, input.url),
        forms: page.forms.length,
        scripts: page.scripts.length,
      },
    },
    headers: pickHeaders(headers),
    detections,
    warnings,
  };
}

const KEPT_HEADERS = ["server", "x-powered-by", "content-type", "cache-control", "strict-transport-security", "content-security-policy", "x-frame-options", "cf-ray", "x-vercel-id", "x-nf-request-id", "x-shopid", "platform", "via"];

function pickHeaders(headers) {
  return Object.fromEntries(KEPT_HEADERS.filter((name) => headers[name] !== undefined).map((name) => [name, headers[name].slice(0, 200)]));
}

function lowerKeys(object) {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [key.toLowerCase(), String(value)]));
}

function countInternal(links, url) {
  if (!url) return null;
  let host;
  try {
    host = new URL(url).host;
  } catch {
    return null;
  }
  return links.filter((link) => {
    try {
      return new URL(link.href).host === host;
    } catch {
      return false;
    }
  }).length;
}
