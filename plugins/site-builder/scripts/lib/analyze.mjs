// Junta o HTML e os cabeçalhos num relatório para a skill: o que a página é,
// as tecnologias visíveis e a prova de cada uma. Não guarda o HTML inteiro.
import { parseHtml } from "./html.mjs";
import { deduce, detect, pixMention } from "./detect.mjs";

export const TOOL = "site-builder";
export const TOOL_VERSION = "0.3.0";

/**
 * @param {{ html: string, headers?: Record<string,string>, url?: string|null, status?: number|null,
 *           redirects?: object[], bytes?: number, truncated?: boolean, contentType?: string,
 *           requestedUrl?: string|null, source?: "fetch"|"file"|"browser", now?: Date,
 *           probe?: { path: string, status: number|null, to?: string, error?: string }[] }} input
 */
export function analyzePage(input) {
  const headers = lowerKeys(input.headers || {});
  const contentType = input.contentType ?? headers["content-type"] ?? "";
  const warnings = [];
  const isHtml = !contentType || /html|xml/i.test(contentType);
  if (!isHtml) warnings.push(`The address answered ${contentType}, not an HTML page; nothing was analyzed.`);
  if (input.status && input.status >= 400) warnings.push(`The page answered HTTP ${input.status}; what was read may be an error page.`);
  if (input.truncated) warnings.push("The page is larger than 2 MB; only the first 2 MB were read.");
  // No navegador, o HTML é o da página já montada: os scripts podem ter
  // acrescentado, tirado ou trocado partes do que o servidor mandou.
  if (input.source === "browser") warnings.push("HTML read in a browser after the page loaded; scripts may have changed some details.");

  const page = parseHtml(isHtml ? input.html : "", input.url || undefined);
  const detections = detect(page, headers, input.probe || []);

  // Página curta pode ser só um site pequeno; sem nenhum título e com script,
  // o conteúdo quase sempre é montado no navegador.
  if (isHtml && page.text.length < 200 && page.headings.length === 0 && page.scripts.some((script) => script.src)) {
    warnings.push("Very little text in the HTML: the page is probably built in the browser by JavaScript, so sections and links may be missing from this read.");
  }
  const pix = pixMention(page);
  if (pix && !detections.payment.length) {
    warnings.push(`Pix is only mentioned in the text ("${pix}"); no cart or payment service was seen, so this alone does not show that the site takes payments.`);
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
      headings: page.headings.map(({ level, text }) => ({ level, text })),
      counts: {
        links: page.links.length,
        internalLinks: countInternal(page.links, input.url),
        forms: page.forms.length,
        scripts: page.scripts.length,
      },
    },
    headers: pickHeaders(headers),
    // Só aparece quando o --probe rodou: status de até 6 endereços do mesmo site.
    ...(input.probe ? { probe: input.probe.slice(0, 6).map(compactProbe) } : {}),
    detections,
    deductions: deduce(detections, page, input.url),
    warnings,
  };
}

const KEPT_HEADERS = ["server", "x-powered-by", "content-type", "cache-control", "strict-transport-security", "content-security-policy", "x-frame-options", "permissions-policy", "referrer-policy", "x-content-type-options", "cf-ray", "cf-cache-status", "x-vercel-id", "x-nf-request-id", "x-shopid", "platform", "via"];

function pickHeaders(headers) {
  return Object.fromEntries(KEPT_HEADERS.filter((name) => headers[name] !== undefined).map((name) => [name, headers[name].slice(0, 200)]));
}

function compactProbe(item) {
  const entry = { path: String(item.path).slice(0, 120), status: Number.isInteger(item.status) ? item.status : null };
  if (item.to) entry.to = String(item.to).slice(0, 120);
  if (item.error) entry.error = String(item.error).slice(0, 80);
  return entry;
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
