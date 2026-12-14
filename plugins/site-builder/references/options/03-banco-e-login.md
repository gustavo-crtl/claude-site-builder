# 3. Banco de dados e login

Só entra no plano se o site guarda dados de clientes, tem área logada ou painel. Uma landing page que só coleta contatos não precisa disso: um formulário (área 5) resolve.

### Supabase
- **O que é:** banco de dados com login pronto, arquivos e regras de acesso por usuário.
- **Para quem:** sites com conta de cliente, painel ou dados que mudam.
- **Preço:** Free com 500 MB de banco, 50 mil usuários ativos por mês, 5 GB de tráfego e 1 GB de arquivos; até 2 projetos ativos. Pro a partir de US$ 25 por mês.
- **Prós:** muito usado com Lovable, Bolt e Claude Code; banco Postgres padrão.
- **Contras:** o projeto grátis é pausado depois de 1 semana sem uso; exige configurar as regras de acesso (RLS) com cuidado.
- **Dificuldade:** média.
- **Fonte do preço:** https://supabase.com/pricing
- **Conferido em:** 2026-12-14

### Firebase (Google)
- **O que é:** banco, login e hospedagem do Google num pacote só.
- **Para quem:** apps simples que querem login com Google e pouco servidor.
- **Preço:** plano Spark sem custo: login até 50 mil usuários ativos por mês; Firestore com 1 GiB, 50 mil leituras e 20 mil gravações por dia; hospedagem com 10 GB guardados e 360 MB de tráfego por dia. Acima disso, plano Blaze, pago pelo uso.
- **Prós:** login pronto e bem documentado; cota grátis generosa para começar.
- **Contras:** banco não relacional, mais difícil de consultar; no Blaze a conta pode crescer sem aviso se não houver limite de gasto.
- **Dificuldade:** média.
- **Fonte do preço:** https://firebase.google.com/pricing
- **Conferido em:** 2026-12-14
