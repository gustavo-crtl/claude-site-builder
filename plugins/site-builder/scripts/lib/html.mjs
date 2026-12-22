// Leitura simples de HTML com expressões regulares. Não precisa ser um parser
// completo: só tira as peças que os detectores usam.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text) {
  return String(text || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    const lower = code.toLowerCase();
    if (lower.startsWith("#x")) return safeChar(parseInt(lower.slice(2), 16), whole);
    if (lower.startsWith("#")) return safeChar(parseInt(lower.slice(1), 10), whole);
    return ENTITIES[lower] ?? whole;
  });
}

function safeChar(code, fallback) {
  return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : fallback;
}

/** Texto visível de um trecho de HTML, com espaços normalizados. */
export function textOf(fragment) {
  return decodeEntities(String(fragment || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

/** Valor de um atributo dentro de uma tag de abertura. */
export function attr(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  if (!match) return null;
  return decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
}

/**
 * @param {string} html
 * @param {string} [baseUrl] para transformar links relativos em absolutos
 */
export function parseHtml(html, baseUrl) {
  const source = String(html || "");
  // Comentários e conteúdo de <script>/<style> não são texto da página.
  const withoutComments = source.replace(/<!--[\s\S]*?-->/g, " ");
  const visible = withoutComments
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ");

  const titleMatch = withoutComments.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const htmlTag = withoutComments.match(/<html\b[^>]*>/i)?.[0] || "";

  const metas = [...withoutComments.matchAll(/<meta\b[^>]*>/gi)].map((match) => match[0]);
  const meta = (key) => {
    const tag = metas.find((candidate) => (attr(candidate, "name") || attr(candidate, "property") || "").toLowerCase() === key);
    return tag ? attr(tag, "content") : null;
  };

  const anchors = [...visible.matchAll(/<a\b([^>]*)>[\s\S]*?<\/a>/gi)].map((match) => ({
    href: attr(`<a ${match[1]}>`, "href") || "",
    start: match.index,
    end: match.index + match[0].length,
  }));
  const headings = [...visible.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map((match) => ({ level: Number(match[1]), text: textOf(match[2]), post: isPostTitle(match, anchors) }))
    .filter((heading) => heading.text)
    .slice(0, 40);

  const links = [...visible.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
    .map((match) => ({ href: absolute(attr(`<a ${match[1]}>`, "href"), baseUrl), text: textOf(match[2]) }))
    .filter((link) => link.href);

  // Links do menu: o --probe confere o status de alguns deles.
  const navLinks = [...visible.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/gi)].flatMap((nav) =>
    [...nav[1].matchAll(/<a\b([^>]*)>/gi)].map((match) => absolute(attr(`<a ${match[1]}>`, "href"), baseUrl)).filter(Boolean),
  );

  // <link> do <head>: idiomas (hreflang), feeds RSS/Atom e sitemap.
  const linkTags = [...withoutComments.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
  const relOf = (tag) => (attr(tag, "rel") || "").toLowerCase().split(/\s+/);
  const languages = [...new Set(linkTags.filter((tag) => relOf(tag).includes("alternate") && attr(tag, "hreflang")).map((tag) => attr(tag, "hreflang")))];
  const feeds = linkTags
    .filter((tag) => relOf(tag).includes("alternate") && /application\/(rss|atom)\+xml/i.test(attr(tag, "type") || ""))
    .map((tag) => absolute(attr(tag, "href"), baseUrl))
    .filter(Boolean);
  const sitemaps = linkTags.filter((tag) => relOf(tag).includes("sitemap")).map((tag) => absolute(attr(tag, "href"), baseUrl)).filter(Boolean);

  // Dados estruturados: só os @type, sem guardar o JSON.
  const jsonLdTypes = [...new Set([...withoutComments.matchAll(/<script\b[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)].flatMap((match) => {
    try {
      return typesOf(JSON.parse(match[1]));
    } catch {
      return [];
    }
  }))].slice(0, 10);

  const scripts = [...withoutComments.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map((match) => ({
    src: absolute(attr(`<script ${match[1]}>`, "src"), baseUrl),
    inline: match[2].trim().slice(0, 20000),
  }));

  const resources = [...withoutComments.matchAll(/<(?:link|img|iframe|source)\b[^>]*>/gi)]
    .map((match) => absolute(attr(match[0], "href") || attr(match[0], "src"), baseUrl))
    .filter(Boolean);

  const forms = [...visible.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)].map((match) => {
    const inputs = [...match[2].matchAll(/<input\b[^>]*>/gi)].map((input) => (attr(input[0], "type") || "text").toLowerCase());
    return { action: absolute(attr(`<form ${match[1]}>`, "action"), baseUrl), inputs };
  });
  const looseInputs = [...visible.matchAll(/<input\b[^>]*>/gi)].map((input) => (attr(input[0], "type") || "text").toLowerCase());

  return {
    title: titleMatch ? textOf(titleMatch[1]) : null,
    description: meta("description") || meta("og:description"),
    generator: meta("generator"),
    language: attr(htmlTag, "lang"),
    headings,
    links,
    navLinks,
    languages,
    feeds,
    sitemaps,
    jsonLdTypes,
    ogImage: meta("og:image"),
    scripts,
    resources,
    forms,
    inputTypes: [...new Set(looseInputs)],
    text: textOf(visible).slice(0, 200000),
    raw: withoutComments,
  };
}

const POST_PATH = /\/(blog|posts?|artigos?|articles?|noticias?|news)\/[^/?#]+|\/\d{4}\/\d{2}\/[^/?#]+/i;

/** Título de post: está dentro de um link para um post, ou tem esse link dentro dele. */
function isPostTitle(heading, anchors) {
  const start = heading.index;
  const end = start + heading[0].length;
  return anchors.some((anchor) => anchor.start < end && anchor.end > start && POST_PATH.test(anchor.href));
}

/** @type de um JSON-LD, inclusive dentro de @graph e de listas. */
function typesOf(node) {
  if (Array.isArray(node)) return node.flatMap(typesOf);
  if (!node || typeof node !== "object") return [];
  const own = node["@type"] ? [node["@type"]].flat().map(String) : [];
  return [...own, ...typesOf(node["@graph"] || [])];
}

function absolute(href, baseUrl) {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("#") || /^javascript:/i.test(trimmed)) return null;
  try {
    return baseUrl ? new URL(trimmed, baseUrl).href : trimmed;
  } catch {
    return trimmed;
  }
}
