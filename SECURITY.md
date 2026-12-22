# Política de segurança

## Como avisar de uma falha nesta ferramenta

Se você achar um problema de segurança no próprio `site-builder`, não abra uma issue pública. Exemplos: o script do site de referência aceitar um endereço interno (`localhost`, IP de rede privada, endereço de metadados da nuvem), visitar outra página além da indicada (fora o `--probe`, que só confere o status de até 6 endereços do mesmo site), mandar cookies ou dados seus, ou a skill escrever fora da pasta `.site/`. Use o botão **Report a vulnerability** na aba Security deste repositório (aviso privado de vulnerabilidade).

Mande a versão (`plugins/site-builder/.claude-plugin/plugin.json`), o sistema operacional, a versão do Node e o menor exemplo que mostra o problema. Não mande chaves nem senhas reais: use valores falsos.

## O que a ferramenta é e o que não é

- O script faz um único GET na página pública que você indicou: até 2 MB, 15 segundos e no máximo 5 redirecionamentos. Não baixa imagens nem scripts e não testa caminhos como `/admin`.
- Com `--probe`, ele confere depois só o status de até 6 endereços do mesmo site (sitemaps, `robots.txt`, RSS e links do menu), sem ler o conteúdo, sem seguir para outro domínio e com a mesma recusa de endereços internos.
- Se o `fetch` falhar e houver navegador na sessão, a skill abre o link, copia o HTML e os cabeçalhos e faz o mesmo probe dentro da página. Ela não clica, não preenche formulários e não abre outras páginas.
- Sem navegador, a skill pode ler a página indicada com o leitor de páginas da sessão, se houver um. Esse leitor é do Claude, não deste plugin: os limites do script (tamanho, tempo, recusa de endereços internos) não valem para ele.
- O script recusa `localhost`, IPs de rede interna e endereços de metadados da nuvem, inclusive quando um domínio aponta para eles na hora da conexão.
- A skill só escreve dentro de `.site/`. Ela não cria o site, não instala nada e não mexe nos seus arquivos.
- O plano não é uma revisão de segurança. Para o código do seu site, veja o [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety). Para um site no ar com dados de clientes, procure uma auditoria profissional.
- O checklist jurídico não substitui um advogado nem um contador.
- Projeto independente, sem vínculo com a Anthropic nem com as empresas citadas.

## In English

To report a security problem in this tool, use the **Report a vulnerability** button in the Security tab of this repository. Do not open a public issue and do not send real keys.
