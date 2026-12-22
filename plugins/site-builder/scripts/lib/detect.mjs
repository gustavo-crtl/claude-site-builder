// Detectores do site de referência. Cada sinal precisa de prova (URL, cabeçalho
// ou trecho do HTML). O script só aponta o que viu; quem explica e deduz é a skill.

/**
 * Tipos de sinal:
 *   url      regex sobre todas as URLs da página (scripts, links, recursos, formulários)
 *   html     regex sobre o HTML bruto, sem comentários (inclui scripts embutidos)
 *   header   { name, pattern } sobre um cabeçalho da resposta
 *   generator regex sobre a meta "generator"
 *   heading  regex sobre os títulos h1 a h3, menos os títulos de posts
 *   linkText regex sobre o texto dos links
 *   text     regex sobre o texto visível
 *   input    tipo de campo de formulário (password, email)
 *   custom   função (context) => provas, para o que pede mais de um dado
 */
export const RULES = [
  // Framework, construtor de sites ou loja pronta
  { id: "nextjs", name: "Next.js", category: "framework", signals: [{ html: /__NEXT_DATA__|\/_next\/static\// }, { header: { name: "x-powered-by", pattern: /next\.js/i } }] },
  { id: "nuxt", name: "Nuxt", category: "framework", signals: [{ html: /window\.__NUXT__|\/_nuxt\// }] },
  { id: "astro", name: "Astro", category: "framework", signals: [{ generator: /^astro/i }, { html: /<astro-island|\/_astro\// }] },
  { id: "gatsby", name: "Gatsby", category: "framework", signals: [{ html: /id="___gatsby"/ }, { generator: /^gatsby/i }] },
  { id: "hugo", name: "Hugo", category: "framework", signals: [{ generator: /^hugo/i }] },
  { id: "eleventy", name: "Eleventy", category: "framework", signals: [{ generator: /^eleventy/i }] },
  { id: "wordpress", name: "WordPress", category: "framework", signals: [{ generator: /^wordpress/i }, { url: /\/wp-(content|includes)\// }] },
  { id: "shopify", name: "Shopify", category: "framework", platform: true, signals: [{ url: /cdn\.shopify\.com|\.myshopify\.com/ }, { header: { name: "x-shopid", pattern: /.+/ } }] },
  { id: "nuvemshop", name: "Nuvemshop", category: "framework", platform: true, signals: [{ url: /nuvemshop|tiendanube/ }] },
  { id: "wix", name: "Wix", category: "framework", platform: true, signals: [{ generator: /^wix/i }, { url: /static\.wixstatic\.com|static\.parastorage\.com/ }, { header: { name: "x-wix-request-id", pattern: /.+/ } }] },
  { id: "webflow", name: "Webflow", category: "framework", platform: true, signals: [{ generator: /^webflow/i }, { html: /data-wf-(page|site)=/ }] },
  { id: "framer", name: "Framer", category: "framework", platform: true, signals: [{ generator: /^framer/i }, { url: /framerusercontent\.com/ }] },
  { id: "squarespace", name: "Squarespace", category: "framework", platform: true, signals: [{ url: /static1\.squarespace\.com/ }, { generator: /^squarespace/i }] },
  { id: "lovable", name: "Lovable", category: "framework", signals: [{ html: /<meta[^>]+content="Lovable[^"]*"|lovable\.dev\/|cdn\.gpteng\.co/i }] },
  { id: "vite", name: "Vite (app React ou Vue)", category: "framework", signals: [{ url: /\/assets\/index-[A-Za-z0-9_-]{6,}\.js/ }] },

  // Hospedagem, pelos cabeçalhos
  { id: "cloudflare", name: "Cloudflare", category: "hosting", signals: [{ header: { name: "server", pattern: /^cloudflare/i } }, { header: { name: "cf-ray", pattern: /.+/ } }] },
  { id: "vercel", name: "Vercel", category: "hosting", signals: [{ header: { name: "x-vercel-id", pattern: /.+/ } }, { header: { name: "server", pattern: /^vercel/i } }] },
  { id: "netlify", name: "Netlify", category: "hosting", signals: [{ header: { name: "x-nf-request-id", pattern: /.+/ } }, { header: { name: "server", pattern: /^netlify/i } }] },
  { id: "github-pages", name: "GitHub Pages", category: "hosting", signals: [{ header: { name: "server", pattern: /^github\.com/i } }] },
  { id: "cloudfront", name: "AWS CloudFront", category: "hosting", signals: [{ header: { name: "x-amz-cf-id", pattern: /.+/ } }] },
  { id: "hostinger", name: "Hostinger", category: "hosting", signals: [{ header: { name: "platform", pattern: /hostinger/i } }] },
  { id: "render", name: "Render", category: "hosting", signals: [{ header: { name: "x-render-origin-server", pattern: /.+/ } }] },
  { id: "fly", name: "Fly.io", category: "hosting", signals: [{ header: { name: "fly-request-id", pattern: /.+/ } }] },
  { id: "cloudflare-cache", name: "Cache da Cloudflare", category: "hosting", signals: [{ header: { name: "cf-cache-status", pattern: /.+/ } }] },

  // Serviços de back-end visíveis no navegador
  { id: "supabase", name: "Supabase", category: "backend", signals: [{ url: /[a-z0-9-]+\.supabase\.co/ }, { html: /https:\/\/[a-z0-9-]+\.supabase\.co/ }] },
  { id: "firebase", name: "Firebase", category: "backend", signals: [{ url: /gstatic\.com\/firebasejs|\.firebaseapp\.com/ }, { html: /[a-z0-9-]+\.firebaseapp\.com/ }] },

  // Pagamento
  { id: "stripe", name: "Stripe", category: "payment", signals: [{ url: /js\.stripe\.com|buy\.stripe\.com|checkout\.stripe\.com/ }] },
  { id: "mercadopago", name: "Mercado Pago", category: "payment", signals: [{ url: /sdk\.mercadopago\.com|mercadopago\.com(\.br)?\/(checkout|subscriptions)|mpago\.(la|li)\// }] },
  { id: "hotmart", name: "Hotmart", category: "payment", signals: [{ url: /pay\.hotmart\.com|go\.hotmart\.com/ }] },
  { id: "kiwify", name: "Kiwify", category: "payment", signals: [{ url: /pay\.kiwify\.com\.br|kiwify\.app/ }] },
  { id: "eduzz", name: "Eduzz", category: "payment", signals: [{ url: /sun\.eduzz\.com|chk\.eduzz\.com/ }] },
  { id: "pagseguro", name: "PagSeguro / PagBank", category: "payment", signals: [{ url: /pagseguro\.uol\.com\.br|pagseguro\.com\.br|pagbank\.com\.br/ }] },
  { id: "paypal", name: "PayPal", category: "payment", signals: [{ url: /paypal\.com\/(sdk|checkoutnow|donate)/ }] },
  { id: "pix-mention", name: "Pix citado na página", category: "payment", signals: [{ text: /\bpix\b/i }] },

  // Login
  { id: "password-form", name: "Formulário com senha", category: "auth", signals: [{ input: "password" }] },
  { id: "login-link", name: "Link de login", category: "auth", signals: [{ linkText: /^(entrar|login|fazer login|acessar|acessar conta|minha conta|sign in|log in)$/i }, { url: /\/(login|entrar|signin|sign-in)(\/|\?|$)/ }] },
  { id: "clerk", name: "Clerk", category: "auth", signals: [{ url: /clerk\.accounts\.dev|clerk\.[a-z0-9.-]+\/npm\/@clerk|js\.clerk\.com/ }] },
  { id: "auth0", name: "Auth0", category: "auth", signals: [{ url: /[a-z0-9-]+\.auth0\.com/ }] },

  // Analytics e pixels
  { id: "ga4", name: "Google Analytics 4", category: "analytics", signals: [{ url: /googletagmanager\.com\/gtag\/js\?id=G-/ }, { html: /gtag\(\s*['"]config['"]\s*,\s*['"]G-/ }] },
  { id: "gtm", name: "Google Tag Manager", category: "analytics", signals: [{ url: /googletagmanager\.com\/gtm\.js/ }, { html: /googletagmanager\.com\/gtm\.js/ }] },
  { id: "meta-pixel", name: "Meta Pixel (Facebook e Instagram)", category: "analytics", signals: [{ url: /connect\.facebook\.net\/[^"' ]*fbevents\.js/ }, { html: /connect\.facebook\.net\/[^"' ]*fbevents\.js|fbq\(\s*['"]init['"]/ }] },
  { id: "tiktok-pixel", name: "TikTok Pixel", category: "analytics", signals: [{ html: /analytics\.tiktok\.com/ }] },
  { id: "hotjar", name: "Hotjar", category: "analytics", signals: [{ url: /static\.hotjar\.com/ }, { html: /static\.hotjar\.com/ }] },
  { id: "clarity", name: "Microsoft Clarity", category: "analytics", signals: [{ url: /clarity\.ms\/tag/ }, { html: /clarity\.ms\/tag/ }] },
  { id: "cloudflare-analytics", name: "Cloudflare Web Analytics", category: "analytics", signals: [{ url: /static\.cloudflareinsights\.com\/beacon/ }] },
  { id: "plausible", name: "Plausible", category: "analytics", signals: [{ url: /plausible\.io\/js\// }] },
  { id: "vercel-analytics", name: "Vercel Analytics", category: "analytics", signals: [{ url: /\/_vercel\/insights\/script\.js|va\.vercel-scripts\.com/ }] },

  // Seções da página
  { id: "pricing", name: "Planos ou preços", category: "sections", signals: [{ heading: /\b(planos?|pre[çc]os?|pricing|plans|investimento|valores)\b/i }] },
  { id: "testimonials", name: "Depoimentos", category: "sections", signals: [{ heading: /depoimentos?|testimonials?|o que .{0,30}dizem|what .{0,30}say/i }] },
  { id: "faq", name: "Perguntas frequentes", category: "sections", signals: [{ heading: /perguntas frequentes|\bfaq\b|d[úu]vidas/i }] },
  { id: "contact", name: "Contato", category: "sections", signals: [{ heading: /\bcontato\b|fale conosco|\bcontact\b/i }, { linkText: /^(contato|fale conosco|contact( us)?)$/i }] },
  { id: "whatsapp", name: "Botão ou link de WhatsApp", category: "sections", signals: [{ url: /wa\.me\/|api\.whatsapp\.com\/send|whatsapp\.com\/send/ }] },
  { id: "email-capture", name: "Campo de e-mail (cadastro ou newsletter)", category: "sections", signals: [{ input: "email" }] },
  { id: "cart", name: "Carrinho de compras", category: "sections", signals: [{ text: /adicionar ao carrinho|adicionar à sacola|add to cart/i }, { url: /\/(cart|carrinho)(\/|\?|$)/ }] },
  { id: "blog", name: "Blog", category: "sections", signals: [{ url: /\/blog(\/|$)/ }] },
  { id: "contact-links", name: "Contato por e-mail ou WhatsApp, sem formulário", category: "sections", signals: [{ custom: contactLinks }] },

  // SEO e conteúdo
  { id: "languages", name: "Mais de um idioma (hreflang)", category: "seo", signals: [{ custom: ({ page }) => (page.languages.length ? [{ source: "link hreflang", text: shorten(page.languages.join(", ")) }] : []) }] },
  { id: "rss", name: "Feed RSS", category: "seo", signals: [{ custom: ({ page }) => page.feeds.slice(0, 1).map((href) => ({ source: "link rss", text: shorten(href) })) }, { custom: probed(/^\/(rss\.xml|feed\.xml|atom\.xml)$/) }] },
  { id: "sitemap", name: "Sitemap", category: "seo", signals: [{ custom: ({ page }) => page.sitemaps.slice(0, 1).map((href) => ({ source: "link sitemap", text: shorten(href) })) }, { custom: probed(/^\/sitemap(-index)?\.xml$/) }] },
  { id: "structured-data", name: "Dados estruturados (JSON-LD)", category: "seo", signals: [{ custom: ({ page }) => (page.jsonLdTypes.length ? [{ source: "json-ld @type", text: shorten(page.jsonLdTypes.join(", ")) }] : []) }] },
  { id: "og-image", name: "Imagem de compartilhamento (og:image)", category: "seo", signals: [{ custom: ({ page }) => (page.ogImage ? [{ source: "meta og:image", text: shorten(page.ogImage) }] : []) }] },
  { id: "og-image-missing", name: "Sem imagem de compartilhamento (og:image)", category: "seo", signals: [{ custom: ({ page }) => (page.ogImage ? [] : [{ source: "meta", text: "no <meta property=\"og:image\"> in the page" }]) }] },

  // Itens jurídicos visíveis
  { id: "privacy-policy", name: "Link para política de privacidade", category: "legal", signals: [{ linkText: /privacidade|privacy/i }, { url: /privacidade|privacy/ }] },
  { id: "terms", name: "Link para termos de uso", category: "legal", signals: [{ linkText: /termos (de uso|e condi[çc][õo]es)|terms (of (use|service)|and conditions)/i }, { url: /\/(termos|terms)/ }] },
  { id: "refund", name: "Política de troca ou reembolso", category: "legal", signals: [{ linkText: /reembolso|devolu[çc][ãa]o|trocas|refund|returns/i }] },
  { id: "cookie-banner", name: "Banner de cookies", category: "legal", signals: [{ url: /cdn-cookieyes\.com|consent\.cookiebot\.com|cdn\.cookielaw\.org|cookiehub\.net/ }, { html: /(id|class)="[^"]*cookie-(banner|consent|notice)[^"]*"/i }] },
  { id: "cnpj", name: "CNPJ na página", category: "legal", signals: [{ text: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/ }] },
];

export const CATEGORIES = ["framework", "hosting", "backend", "payment", "auth", "analytics", "sections", "seo", "legal"];

const PLATFORM_NOTE = "Esta plataforma hospeda os sites que monta (dedução, não cabeçalho).";
const MAX_EVIDENCE = 3;

/**
 * @param {ReturnType<import("./html.mjs").parseHtml>} page
 * @param {Record<string, string>} headers cabeçalhos em minúsculas
 * @param {{ path: string, status: number|null }[]} [probe] resultado do --probe
 */
export function detect(page, headers = {}, probe = []) {
  const urls = [
    ...page.scripts.map((script) => script.src),
    ...page.resources,
    ...page.links.map((link) => link.href),
    ...page.forms.map((form) => form.action),
  ].filter(Boolean);
  const inputs = new Set([...page.inputTypes, ...page.forms.flatMap((form) => form.inputs)]);

  const found = Object.fromEntries(CATEGORIES.map((category) => [category, []]));
  for (const rule of RULES) {
    const evidence = [];
    for (const signal of rule.signals) {
      for (const item of matchSignal(signal, { page, headers, urls, inputs, probe })) {
        if (evidence.length < MAX_EVIDENCE && !evidence.some((existing) => existing.text === item.text)) evidence.push(item);
      }
    }
    if (evidence.length) found[rule.category].push({ id: rule.id, name: rule.name, evidence });
  }

  // "Pix" no texto pode ser assunto de um post ou de uma demonstração. Só conta
  // como pagamento se a página também mostra que vende.
  if (!sells(found)) found.payment = found.payment.filter((item) => item.id !== "pix-mention");

  // Shopify, Wix, Framer e afins hospedam o próprio site.
  for (const item of found.framework) {
    const rule = RULES.find((candidate) => candidate.id === item.id);
    if (rule.platform && !found.hosting.some((host) => host.id === item.id)) {
      found.hosting.unshift({ id: item.id, name: item.name, evidence: [{ source: "deduced", text: PLATFORM_NOTE }] });
    }
  }
  return found;
}

const STORE_PLATFORMS = ["shopify", "nuvemshop"];

/** Há carrinho, loja pronta ou outro serviço de pagamento na página? */
function sells(found) {
  return found.payment.some((item) => item.id !== "pix-mention")
    || found.sections.some((item) => item.id === "cart")
    || found.framework.some((item) => STORE_PLATFORMS.includes(item.id));
}

/** Trecho em que a página cita Pix, ou null. */
export function pixMention(page) {
  return snippetMatches(page.text, /\bpix\b/i, "text")[0]?.text ?? null;
}

function matchSignal(signal, context) {
  const { page, headers, urls, inputs } = context;
  if (signal.url) {
    return urls.filter((url) => signal.url.test(url)).slice(0, MAX_EVIDENCE).map((url) => ({ source: "url", text: shorten(url) }));
  }
  if (signal.html) return snippetMatches(page.raw, signal.html, "html");
  if (signal.text) return snippetMatches(page.text, signal.text, "text");
  if (signal.generator) {
    return page.generator && signal.generator.test(page.generator) ? [{ source: "meta generator", text: page.generator }] : [];
  }
  if (signal.header) {
    const value = headers[signal.header.name];
    return value !== undefined && signal.header.pattern.test(value) ? [{ source: "header", text: `${signal.header.name}: ${shorten(value)}` }] : [];
  }
  if (signal.heading) {
    return page.headings.filter((heading) => !heading.post && signal.heading.test(heading.text)).slice(0, MAX_EVIDENCE).map((heading) => ({ source: `h${heading.level}`, text: shorten(heading.text) }));
  }
  if (signal.linkText) {
    return page.links.filter((link) => signal.linkText.test(link.text)).slice(0, MAX_EVIDENCE).map((link) => ({ source: "link", text: `${shorten(link.text, 40)} → ${shorten(link.href, 80)}` }));
  }
  if (signal.custom) return signal.custom(context);
  if (signal.input) return inputs.has(signal.input) ? [{ source: "form", text: `<input type="${signal.input}">` }] : [];
  return [];
}

// Deduções: o que não aparece de fora, tirado da combinação de detecções.
// Ficam fora de `detections` para a skill escrever "dedução" ao lado.
const STATIC_GENERATORS = ["astro", "hugo", "eleventy"];
const STATIC_HOSTS = {
  cloudflare: "Provavelmente Cloudflare Pages ou Workers com arquivos estáticos",
  vercel: "Provavelmente publicado na Vercel como site estático",
  netlify: "Provavelmente publicado na Netlify como site estático",
};

/**
 * @param {Record<string, {id: string, name: string, evidence: {source: string, text: string}[]}[]>} found
 * @param {ReturnType<import("./html.mjs").parseHtml>} page
 * @param {string|null} [url]
 * @returns {{ claim: string, because: string }[]}
 */
export function deduce(found, page, url) {
  const has = (category, id) => found[category].find((item) => item.id === id);
  const proof = (item) => `${item.name} (${item.evidence[0].source}: ${shorten(item.evidence[0].text, 60)})`;
  const generator = found.framework.find((item) => STATIC_GENERATORS.includes(item.id));
  const deductions = [];

  if (generator) {
    for (const [hostId, claim] of Object.entries(STATIC_HOSTS)) {
      const host = has("hosting", hostId);
      if (host) deductions.push({ claim, because: `${proof(generator)} + ${proof(host)}` });
    }
    const rss = has("seo", "rss");
    const blog = has("sections", "blog");
    if (rss && blog) {
      deductions.push({ claim: "Posts escritos em Markdown dentro do projeto", because: `${proof(generator)} + ${proof(rss)} + ${proof(blog)}` });
    }
  }

  const site = siteDomain(url);
  const ownEmail = site && page.links.map((link) => link.href).find((href) => /^mailto:/i.test(href) && emailDomain(href) && (emailDomain(href) === site || emailDomain(href).endsWith(`.${site}`)));
  if (ownEmail) {
    deductions.push({ claim: "E-mail no domínio do próprio site; o serviço de e-mail não é visível de fora", because: shorten(ownEmail.replace(/\?.*$/, ""), 80) });
  }
  return deductions;
}

function siteDomain(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function emailDomain(mailto) {
  return mailto.replace(/^mailto:/i, "").split("?")[0].split("@")[1]?.toLowerCase() || null;
}

/** Endereço do --probe que respondeu 200, como prova. */
function probed(pathPattern) {
  return ({ probe }) => (probe || [])
    .filter((item) => item.status === 200 && pathPattern.test(item.path))
    .slice(0, 1)
    .map((item) => ({ source: "probe", text: `${item.path} answered 200` }));
}

/** Contato só por link: mailto ou WhatsApp, e nenhum formulário na página. */
function contactLinks({ page }) {
  if (page.forms.length) return [];
  return page.links
    .filter((link) => /^mailto:/i.test(link.href) || /wa\.me\/|api\.whatsapp\.com\/send|whatsapp\.com\/send/.test(link.href))
    .slice(0, 2)
    .map((link) => ({ source: "link", text: shorten(link.href.replace(/\?.*$/, ""), 80) }));
}

function snippetMatches(source, pattern, label) {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const results = [];
  for (const match of source.matchAll(new RegExp(pattern.source, flags))) {
    const start = Math.max(0, match.index - 30);
    const end = Math.min(source.length, match.index + match[0].length + 30);
    results.push({ source: label, text: source.slice(start, end).replace(/\s+/g, " ").trim() });
    if (results.length >= MAX_EVIDENCE) break;
  }
  return results;
}

function shorten(text, max = 120) {
  const value = String(text);
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
