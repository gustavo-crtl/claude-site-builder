# Formato dos arquivos de opções

Cada arquivo `01-` a `10-` cobre uma área do plano. Cada opção é uma seção `###` com estes campos, um por linha:

- **O que é:** uma frase, sem jargão.
- **Para quem:** o caso em que a opção faz sentido.
- **Preço:** o valor como aparece na página oficial, na moeda dela.
- **Prós:** e **Contras:** curtos.
- **Dificuldade:** fácil, média ou difícil, para quem nunca programou.
- **Fonte do preço:** link `https://` da página oficial de preços.
- **Conferido em:** data `AAAA-MM-DD` da última leitura da fonte.

No arquivo `10-juridico.md` os itens trocam **Preço** e **Fonte do preço** por **Fonte** (a lei ou o guia oficial).

## Regras para a skill

- Use só os valores destes arquivos. Não invente preço nem complete com memória.
- Mostre a data de conferência junto do preço. Se ela tiver mais de 90 dias, avise que o preço pode ter mudado.
- Preço em dólar ou euro é cobrado no cartão internacional, com câmbio e IOF por cima.
- Linhas que começam com **Atenção:** trazem uma dúvida ou conflito da própria fonte. Repita o aviso no plano.

Para listar as opções vencidas: `npm run check-dates`.
