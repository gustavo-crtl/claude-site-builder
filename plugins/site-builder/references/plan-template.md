# Modelo do plano

O plano é salvo em dois arquivos com o mesmo nome em `.site/`: `AAAA-MM-DD-plano.md` (para a pessoa) e `AAAA-MM-DD-plano.json` (para conferência). Use a data de hoje; se o nome já existir, acrescente `-2`, `-3`. Os dois precisam dizer a mesma coisa.

## Regras de conteúdo

- Cada opção da stack é uma seção `###` de um arquivo de `references/options/`, com o nome **exatamente** como está no título.
- O preço vem do campo **Preço** daquela opção, copiado ou resumido sem mudar nenhum número. Não calcule equivalências (por exemplo, "R$ 40 por ano" não vira "R$ 3,33 por mês").
- `checkedAt` e `source` são os campos **Conferido em** e **Fonte do preço** da opção.
- Cada alternativa também é um título `###` de algum arquivo de opções, escrito igual (pode ser de outra área). Não vale plano pago da mesma ferramenta ("Tally (Pro)"), ferramenta fora dos arquivos ("WhatsApp", "Gmail pessoal") nem "fazer no próprio código": isso vai no texto do `why` da escolha, não em `alternatives`.
- Se a opção tem uma linha **Atenção:**, repita o aviso no plano.
- Uma área sem uso neste site (banco numa landing, pagamento num portfólio) vai para `skipped`, com o motivo, e não para `stack`.
- Uma área pode ter mais de uma escolha quando são coisas diferentes (domínio e e-mail, por exemplo).

## Arquivo .md

```markdown
# Plano do site: <nome curto do projeto>

<data> · feito com /site-builder:site

**O que assumi:** <lista curta; omita a linha se nada foi assumido>

## 1. Resumo
<3 linhas: o que é, para quem, o objetivo da página>

## 2. Stack recomendada
| Área | Escolha | Por quê | Preço (conferido em) |
|------|---------|---------|----------------------|
<uma linha por escolha; na coluna Área, o nome do area-index (Domínio e e-mail), não o id; preço com a data entre parênteses e o link da fonte>

**Alternativas:** <uma linha por área (pelo nome): opção e quando trocar>

**Áreas que este site não precisa:** <nome da área: motivo>

## 3. Custo por mês
- **Mínimo:** <reais> + <dólares>, com <quais planos>
- **Máximo:** <reais> + <dólares>, se <o que faz subir>
- **Taxas por venda:** <quando houver pagamento>
- **Por ano:** <domínio e outros custos anuais>
Preço em dólar é cobrado no cartão internacional, com câmbio e IOF por cima.

## 4. Roteiro
1. **<passo>**: <o que fazer, em 1 ou 2 frases>
   > <pedido pronto para colar no Claude ou na ferramenta escolhida>
<de 5 a 9 passos, na ordem em que a pessoa deve fazer>

## 5. Antes de lançar
- [ ] <item do checklist jurídico>: <o que fazer> (<base legal>, <link>)
- [ ] Rodar `/app-safety:safety` no código antes de divulgar (plugin separado; só vale se você tem o código, como no Claude Code).

## 6. Palavras deste plano
- **<termo>**: <uma frase>. Mais em `/dev-explained:explain <id>` (plugin separado).

As 21 palavras, sem instalar nada: [glossário do dev-explained](https://github.com/gustavo-crtl/claude-dev-explained/blob/main/docs/glossario.pt.md).

---
Projeto independente, sem vínculo com a Anthropic nem com as empresas citadas. Os preços mudam: confira no link antes de assinar. Não substitui um advogado nem um contador.
```

## Arquivo .json

```json
{
  "tool": "site-builder",
  "date": "AAAA-MM-DD",
  "mode": "interview | reference | area",
  "siteType": "loja | landing | agendamento | curso | saas | portfolio",
  "goal": "contatos | vender | whatsapp | lista-de-espera | null",
  "assumptions": ["texto"],
  "stack": [
    {
      "area": "pagamento",
      "option": "Mercado Pago (Checkout Pro)",
      "why": "texto",
      "price": "Pix 0,99% (recebe na hora); sem mensalidade",
      "monthly": { "brl": 0, "usd": 0 },
      "checkedAt": "2026-12-14",
      "source": "https://...",
      "alternatives": [{ "option": "Asaas", "why": "texto" }]
    }
  ],
  "skipped": [{ "area": "banco-e-login", "why": "texto" }],
  "cost": {
    "monthly": { "min": { "brl": 0, "usd": 0 }, "max": { "brl": 0, "usd": 0 } },
    "perSale": ["texto"],
    "yearly": { "brl": 40, "usd": 0 }
  },
  "legal": ["Política de privacidade", "Direito de arrependimento (7 dias)"],
  "terms": ["deploy", "webhook"],
  "reference": null
}
```

- `monthly` é a mensalidade fixa do plano escolhido daquela opção (0 se for o grátis), em números, sem câmbio. Cada valor diferente de 0 precisa aparecer no **Preço** da opção.
- `cost.monthly.min` soma os `monthly` da stack; `max` inclui o próximo plano de quem tende a precisar subir.
- `legal` usa os títulos `###` de `10-juridico.md`, exatamente.
- `terms` usa os ids do dev-explained listados em `writing-rules.md`.
- `reference` só no modo site de referência:

```json
{
  "url": "https://...",
  "seen": ["framer", "cloudflare", "whatsapp"],
  "deduced": ["Não dá para ver de fora se há banco de dados; pelo tipo de site, provavelmente não há."]
}
```

`seen` lista os `id` de todas as detecções do relatório (`.site/reference.json`), sem tirar nem pôr.
