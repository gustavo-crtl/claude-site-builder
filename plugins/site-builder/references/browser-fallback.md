# Plano B: ler o site de referência pelo navegador

Use só quando o `fetch` falhou e a sessão tem uma ferramenta de navegador (o navegador do app, o Claude in Chrome ou um navegador na nuvem). Não pergunte antes: siga os passos.

Salve os arquivos na mesma pasta onde iria o `reference.json` (no plugin, `.site/`) e chame o `site.mjs` do mesmo jeito da seção 2 do SKILL.md.

1. Abra o link no navegador.
2. Rode na página o código abaixo e salve o resultado em `page.html`:
   ```js
   document.documentElement.outerHTML
   ```
3. Rode na página o código abaixo e salve o resultado em `headers.json`. Ele pega os cabeçalhos da página e confere só o status de até 6 endereços do mesmo site (sitemaps, robots.txt, RSS e links do menu), como o `--probe`:
   ```js
   (async () => {
     const here = new URL(location.href); here.hash = "";
     const r = await fetch(here, { cache: "no-store" });
     const nav = [...document.querySelectorAll("nav a[href]")]
       .map((a) => { try { const u = new URL(a.getAttribute("href"), here); u.hash = ""; return u; } catch { return null; } })
       .filter((u) => u && /^https?:$/.test(u.protocol) && u.hostname === here.hostname && u.href !== here.href)
       .map((u) => u.href);
     const at = (p) => new URL(p, here.origin).href;
     const order = [at("/sitemap.xml"), at("/sitemap-index.xml"), at("/robots.txt"), at("/rss.xml"), nav[0], nav[1], at("/feed"), ...nav.slice(2)];
     const probe = [];
     for (const t of [...new Set(order.filter(Boolean))].slice(0, 6)) {
       const path = new URL(t).pathname;
       try { const x = await fetch(t, { cache: "no-store" }); const end = new URL(x.url); probe.push(end.pathname === path ? { path, status: x.status } : { path, status: x.status, to: end.pathname }); }
       catch { probe.push({ path, status: null, error: "failed" }); }
     }
     const headers = Object.fromEntries([...r.headers]
       .filter(([k]) => !/^(report-to|nel|date|alt-svc|server-timing|priority|set-cookie)$/.test(k))
       .map(([k, v]) => [k, v.slice(0, 200)]));
     return JSON.stringify({ headers, probe });
   })()
   ```
4. Rode, sozinho, o `analyze` com `--html` apontando para `page.html`, `--headers` para `headers.json`, `--url "<link>"`, `--browser` e o `--out` de sempre.

O relatório sai com `source: "browser"` e um aviso de que o HTML foi lido depois de a página carregar: mostre esse aviso.

No navegador, faça só isso: não clique, não preencha formulários e não abra outras páginas.

Se o plano B também falhar, diga isso em uma frase e ofereça duas saídas: salvar a página no navegador (Ctrl+S, "Página da Web, somente HTML") e passar o `.html`, ou seguir pela entrevista.
