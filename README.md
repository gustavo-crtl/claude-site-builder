# claude-site-builder

> **Projeto independente, sem vínculo com a Anthropic nem com as empresas citadas.** Em desenvolvimento: a skill funciona, mas ainda não foi publicada.

Quer criar seu site sozinho? O que usar em cada parte, quanto custa e o passo a passo, da ideia ao jurídico.

Plugin do Claude Code (`/site-builder:site`) para quem quer criar um site ou app sem saber programar. Ele funciona de dois jeitos: uma entrevista curta sobre o site que você quer, ou o link de um site que você admira. O resultado é a stack recomendada, com custo e alternativas, um roteiro com pedidos prontos para colar no Claude e o checklist jurídico (LGPD e Código de Defesa do Consumidor).

## Estado

- **Etapa 1 (pronta):** o script que lê o site de referência e as páginas de exemplo com gabarito.
- **Etapa 2 (pronta):** os arquivos de opções das 10 áreas, com preço, link da página oficial e data de conferência, e o checklist jurídico com a lei de cada item.
- **Etapa 3 (pronta):** a skill (entrevista, plano e site de referência) e as rodadas de avaliação.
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

## Opções por área e datas dos preços

Os arquivos ficam em `plugins/site-builder/references/options/`, um por área: ideia, onde construir, banco e login, pagamento, automação, visual, hospedagem, domínio e e-mail, analytics e jurídico. Cada opção traz o que é, para quem serve, preço, prós, contras, dificuldade, o link da página oficial de preços e a data em que foi conferida. O formato está em `00-formato.md`.

Preço muda. Para ver o que foi conferido há mais de 90 dias:

```bash
npm run check-dates
# ou, simulando outra data
node plugins/site-builder/scripts/check-dates.mjs --today 2027-06-01 --days 90
```

O script sai com erro se alguma opção estiver sem preço, sem link https ou sem data.

## Testes

```bash
npm test
```

São 6 páginas de exemplo em `examples/pages/` (marcas e domínios fictícios), cada uma com um gabarito do que deve ser detectado. O teste exige o conjunto exato: um detector a mais também falha. Há testes também para o guarda de endereços, para a leitura com um servidor local (redirecionamentos, limite de tamanho, tempo esgotado, gzip e cookies) para a linha de comando e para os arquivos de opções (toda opção com preço, fonte e data, e todo item jurídico com fonte oficial do governo).

## Avaliação da skill

A skill é avaliada rodando o Claude Code sem interface (`claude -p`) numa pasta nova, fora do repositório. Depois, o plano salvo em `.site/` é conferido com `tests/eval/compare.mjs`.

```bash
# Um perfil de entrevista (examples/profiles/<nome>/expected.json traz o pedido e o gabarito)
node tests/eval/run.mjs profile confeitaria-pix --round 1

# Uma página de referência (a pasta recebe só page.html e headers.json, sem o gabarito)
node tests/eval/run.mjs page wordpress-contabilidade --round 1

# Conferir um plano já salvo
node tests/eval/compare.mjs .site/2026-12-14-plano.json --profile examples/profiles/confeitaria-pix/expected.json
```

O que a conferência exige:

- Toda opção e toda alternativa existem nos arquivos de opções, com o nome exato.
- Os números do preço e a mensalidade estão no campo Preço, e a data e o link batem com o arquivo.
- As áreas de 1 a 9 aparecem todas, cada uma na stack ou entre as puladas.
- Os itens jurídicos e os termos do [claude-dev-explained](https://github.com/gustavo-crtl/claude-dev-explained) existem, e o `.md` tem o rodapé.
- No perfil, as escolhas estão entre as aceitas, o custo cabe no orçamento e os itens jurídicos obrigatórios estão lá.
- Na página, o plano cita exatamente o que o script detectou.

As rodadas usam o login do Claude Code do computador, ou seja, os limites do seu plano, e não fazem parte do `npm test`. Resultado em 2026-12-14: 5 perfis e 6 páginas, 3 rodadas cada, 29 de 33 passaram. As 4 falhas eram alternativas fora dos arquivos de opções. Depois da correção na skill, os 4 casos passaram nas 8 rodadas extras.

## Licença

MIT.
