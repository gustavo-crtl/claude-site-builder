# claude-site-builder

> **Projeto independente, sem vínculo com a Anthropic nem com as empresas citadas.** Em desenvolvimento: a skill ainda não existe.

Quer criar seu site sozinho? O que usar em cada parte, quanto custa e o passo a passo, da ideia ao jurídico.

Plugin do Claude Code (`/site-builder:site`) para quem quer criar um site ou app sem saber programar. Ele funciona de dois jeitos: uma entrevista curta sobre o site que você quer, ou o link de um site que você admira. O resultado é a stack recomendada, com custo e alternativas, um roteiro com pedidos prontos para colar no Claude e o checklist jurídico (LGPD e Código de Defesa do Consumidor).

## Estado

- **Etapa 1 (pronta):** o script que lê o site de referência e as páginas de exemplo com gabarito.
- **Etapa 2:** os arquivos de opções por área, com preços conferidos na fonte oficial e datas.
- **Etapa 3:** a skill (entrevista, plano e site de referência) e as rodadas de avaliação.
- **Etapa 4:** README completo, GIF e publicação.

## Script do site de referência

Node 18 ou mais novo, sem dependências.

```bash
# Lê uma página pública (um único GET) e grava o relatório
node plugins/site-builder/scripts/site.mjs fetch exemplo.com.br --out .site/reference.json

# Mesmo relatório a partir de um HTML salvo, sem internet
node plugins/site-builder/scripts/site.mjs analyze --html pagina.html --headers cabecalhos.json --url https://exemplo.com.br/
```

O que ele faz e o que não faz:

- Lê só a página que você indicou: um GET, até 2 MB, 15 segundos e no máximo 5 redirecionamentos. Não baixa imagens nem scripts e não visita outras páginas.
- Recusa `localhost`, IPs de rede interna e endereços de metadados da nuvem, inclusive quando um domínio aponta para eles.
- Não envia cookies nem dados seus. O User-Agent é genérico (`site-builder/0.1`). Cookies da resposta aparecem só com o nome, sem o valor.
- Detecta framework ou construtor de sites, hospedagem, serviços de back-end visíveis, pagamento, login, analytics, seções da página e links jurídicos. Cada item vem com a prova (URL, cabeçalho ou trecho do HTML).
- Não procura falhas e não testa caminhos como `/admin`. Para isso, há o [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety), que lê o código do seu próprio projeto.

## Testes

```bash
npm test
```

São 6 páginas de exemplo em `examples/pages/` (marcas e domínios fictícios), cada uma com um gabarito do que deve ser detectado. O teste exige o conjunto exato: um detector a mais também falha. Há testes também para o guarda de endereços, para a leitura com um servidor local (redirecionamentos, limite de tamanho, tempo esgotado, gzip e cookies) e para a linha de comando.

## Licença

MIT.
