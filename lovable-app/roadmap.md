# Roadmap

## Recebimento manual em USDC
- [x] Adicionar configuração de carteira pública e rede, instruções de pagamento e confirmação manual auditada, mantendo BRL e USDC separados e sem processar pagamentos automaticamente.
- [x] Conferir tela autenticada em computador e celular, rede não presumida e bloqueios sem organização; 104 testes passaram, permissões das tabelas e controles das funções conferidos.
- [ ] BLOQUEADO por dados reais: verificar salvamento da carteira e confirmação manual ponta a ponta; falta organização, rede escolhida, carteira pública e transação real conferida pelo titular.
- [ ] BLOQUEADO pelo titular: definir a rede e informar somente o endereço público da carteira; nenhuma chave privada ou frase de recuperação deve ser enviada.

## Lucro de produtos e propostas de serviços
- [x] Adicionar simulação de lucro com custos completos, tempo de trabalho, IA e alerta de prejuízo; cálculos cobertos por testes.
- [x] Preparar pacotes de serviços com entregas, prazo e condições e botão para salvar pelas ações comerciais existentes; custos internos não aparecem no texto do cliente.
- [x] Verificar simulação de produto (R$26,50), prejuízo, serviço (R$45,00), texto, recarga e celular de 390px sem corte lateral; 100 testes passaram e build OK.
- [ ] BLOQUEADO por dados reais: conferir salvamento do pacote e criação de proposta para cliente. A conta não tem organização; botão bloqueado confirmado, nenhum cadastro fictício criado.

## Refinamento visual profissional
- [x] Refinar cores, navegação, títulos e cartões dos agentes sem alterar execução ou dados.
- [x] Conferir agentes e painel em 1280px, 743px e 390px; atalhos e menu móvel verificados, sem corte lateral ou erros de página.

## Melhorias de uso diário — solicitação atual
- [x] Reunir no painel pendências, aprovações e últimas execuções; verificado com operador.
- [x] Adicionar regras de retorno após 1 dia, agenda de próximas ações e oportunidades paradas após 7 dias; cálculos cobertos por testes e gravações protegidas pelos controles e auditoria existentes.
- [x] Adicionar atalhos dos agentes; verificado preenchimento sem execução automática.
- [x] Apresentar relatório comercial por etapa, propostas pendentes e atendimentos abertos, limitado aos registros carregados e sem tratar negociação como faturamento.
- [x] Adicionar busca e filtros de revisão em Publicações sem alterar os textos e hashes aprovados; busca preservada após recarga.
- [x] Adicionar guia GitHub em Configurações sem afirmar sincronização; telas verificadas em 1280px e 390px.
- [ ] BLOQUEADO pelo titular: cadastros reais — o operador confirmou que ainda não tem nome de organização nem clientes. Nenhuma organização ou cliente fictício criado; agenda e relatórios permanecem sem dados para conferir.
- [ ] Confirmar Budluk/plataforma-agentes na interface Git do Lovable — depende da conferência do titular.

## Autenticação automática CloneStudio
- [x] Preparar autenticação Cloudflare Access vinculada ao endereço HTTPS exato; 83 testes passaram, incluindo envio em GET/POST, ausência de credenciais, troca de domínio/porta, recusa de redirects e não envio ao serviço local. Configurações e botão verificados com operador em desktop/390px; consulta atual recusada sem túnel, sem erros de página.
- [x] Confirmar as permissões mínimas do token da API Cloudflare: Tunnel Edit, DNS Edit, Zone Read, Access Apps and Policies Edit e Access Service Tokens Edit, com recursos limitados.
- [ ] ADIADO pelo titular: túnel permanente exige um domínio próprio (custo e renovação). Sem domínio, o Studio permanece somente local (http://127.0.0.1:8787) e a consulta remota é recusada com segurança.

## Conclusão solicitada — todas as áreas
- [x] Entregar workspace comercial por organização: CRM, funil, catálogo, propostas em rascunho e atendimento, com persistência e acesso por associação; clientes e anotações lidos após recarga, oportunidade movida e atendimento encerrado.
- [x] Entregar aprovações comerciais, exportação auditada e anexos com links temporários; arquivo JSON baixado após SIM, aprovação consumida, anexo privado salvo e download aberto.
- [x] Provisionar proteção HMAC de documentos sem armazenar CPF/CNPJ em texto puro; conferida impressão de 64 caracteres, últimos quatro dígitos e auditoria, sem acesso autenticado ao token.
- [x] Entregar análise comercial de agentes sem execução externa e acompanhar automações como rascunhos; permissão solicitada/aprovada/consumida, resultado do agente exibido e auditado.
- [x] Verificar novos fluxos autenticados, testes de segurança e visual em 390/743/1280px; 76 testes unitários e commercial-application.database.sql passaram; nenhum erro de página ou overflow; menu móvel e recusa ao operador sem associação confirmados. Organizações temporárias de testes ficam isoladas sem permissão temporária de operador; auditorias imutáveis preservadas.
- [ ] Concluir integrações externas — cobrança/produto e app privado Shopify, túnel público CloneStudio (adiado: sem domínio) e autorização GitHub dependem do titular.

## Vitrine, carrinho, Studio e GitHub
- [x] Make store management actionable: refresh, catalog navigation and explicit Shopify administration links; operator verified actual Shopify billing refusal, both catalog buttons, admin destinations and mobile/desktop layouts; 10 tests passed. No store records changed.
- [ ] Restore Shopify catalog access — live Storefront API returns HTTP 402; store owner must regularize Shopify billing. No credential reset or simulated catalog.
- [x] Organize external store platforms with explicit disconnected/setup-needed states; verified WooCommerce connector, Shopify native flow and catalog availability for Magento, PrestaShop, Wix and Squarespace; Mercado Livre and Nuvemshop need custom integration.
- [x] Scope Vendas to managing the user's external online stores across niches, not selling CentralIA.
- [x] Add explicitly unsaved preview products, search/category filters, editable cart and blocked checkout review; operator verified quantity 2 × R$19.90 = R$39.80, empty state on reload and no real orders/payments.
- [x] Redesign Studio with grouped developer tools, structured/free-text requests, result console and session history; import fields follow contract; verified safe service refusal, 25 tests and desktop/741px/390px layouts with no page errors or overflow.
- [x] Implement authorized Shopify catalog/cart/checkout and product details; verified operator live empty catalog, refresh, missing product, disabled empty checkout and desktop/741px/390px layouts without page errors; 31 related tests passed. WooCommerce connection was declined.
- [ ] Verify Shopify purchase end-to-end — connected store has zero products; waiting for a real product supplied by the user, without inventing or creating store data.
- [ ] Private Shopify orders, customers and stock management — requires store-owner Admin API app authorization; native Storefront access does not expose private administration.
- [ ] ADIADO: pedido real no CloneStudio — o titular adiou o túnel HTTPS público até ter um domínio; modo somente local permanece.
- [x] Enviar o código atual do app para Budluk/plataforma-agentes na pasta lovable-app/ — commit b70ada4 no ramo main, 108 arquivos novos ou alterados, conferido pela API do GitHub; os 47 arquivos que só existem no repositório foram mantidos.
- [ ] Connect automatic GitHub sync and confirm repository creation — requires the user's Git authorization in Lovable settings; agent cannot inspect that connection.
- [x] Credits mean Lovable building credits; do not add in-app credit billing.

## Vendas e funil — visual de loja
- [x] Redesign the existing sales and funnel workspace with commerce-style navigation, accessible forms and readable results, preserving all execution and safety rules.
- [x] Verify operator sales calculations (60% margin, R$18 profit, R$20 suggested price, 56 break-even units), a complete demonstration campaign diagnosis (R$19,670 revenue), desktop/741px/phone layouts without overflow or runtime errors; 19 related tests passed.

## Commercial Phase 2 (uploaded specification)
- [x] Apply 41 additive commercial tables plus customer_360 for tenants, CRM, pipeline, catalog, proposals, service, workflows and privacy; existing agents and hard gates unchanged.
- [x] Enforce membership-scoped access, tenant-safe references, append-only events, catalog discount ceilings, private attachments and audited single-use approvals; remove inherited broad grants explicitly.
- [x] Verify two-tenant isolation, agent grants, immutable events, excess discount refusal, export authorization/audit, administrative reads and audit-chain hashes through both retained rollback-contained database suites; generated types refreshed; 54 existing tests passed.
- [x] Record results and A3–A6 boundaries in .lovable/reviews/phase2-validation.md; document tokenization stays disabled because secret provisioning is outside this phase; no test organizations remain.

- [x] Improve visual hierarchy, contrast, keyboard focus, mobile navigation and central request screen; verify signed-in painel, Vendas, Studio and commercial pages at desktop, phone and 743px with no overflow or page errors; mobile drawer navigation confirmed.

- [x] Correct Studio connection status and refresh, duplicate import field and page metadata; verified all actions at desktop, phone and 741px, settings link and safe network refusal; 20 Studio tests passed.

- [x] Add independent site publication for approved saved drafts, with single-use approval and atomic audit; visitor page is /site, social sends remain simulated.
- [x] Verify publication listing, saved pending approval, content audit #12, public signed-out page and desktop/mobile layout; 51 tests passed.
- [x] Approve and publish saved draft #2 — approval #5 consumed, publication #1 visible to signed-out visitors on /site, audit #21 saved and chain intact; verified desktop/mobile, no new funnel execution.

- [x] Migrate CentralIA (Python CLI) to web control panel on Lovable Cloud
- [x] Confirm AI provider: keep Groq — key saved, live Groq call returns 200
- [x] Confirm access: only the first account is operator
- [x] Verify the app itself reaches Groq through its own runtime (central panel shows "IA: Groq · openai/gpt-oss-20b" and routed a real request)
- [x] Update the panel with the repo's newer code (music tabling, sales/funnel identity, research limit, dev limits + token budget, LLM retries, audit-degraded warnings, tool monitor path-only checks)
- [x] Migrate the new Studio/CloneStudio area (contracts, gate, supervised client, panel page, central routing)
- [x] Studio can reach the operator's machine through one address they choose: http only on loopback, https only for a host listed in STUDIO_ALLOWED_HOSTS
- [ ] ADIADO: endereço HTTPS público e host em Configurações — o titular ainda não tem domínio; o endereço informado permanece local (http://127.0.0.1:8787).
- [x] User operator account exists; verified authenticated access with its own session
- [x] Confirm the requested operator email matches the existing account; inspect sign-in and signup on desktop/mobile
- [x] Add operator-only runtime settings and Groq secret status (key changes remain in Cloud's secure form)
- [x] Add per-agent prompts, temperature, token limits and execution logs
- [x] Verify saved settings and agent execution end-to-end (save/reload, real Groq music request, logs, desktop/mobile)
- [x] Inspect all 11 agents on desktop/mobile in the existing dark theme, expand fixed contracts, refresh logs and inspect secret-update guidance
- [ ] ADIADO: confirmar que o pedido chega ao CloneStudio por túnel público — adiado pelo titular; o endereço local atual é recusado com segurança, sem conexão.
- [x] Execute research → summary → funnel analysis → content in the operator panel; verified audit events #9–#12, proposal #5 and saved draft #2 on desktop/mobile; hash chain intact (13 events). Campaign numbers were explicitly a demonstration, nothing published.
- [x] Recheck research/summary and analysis execution at phone width, fix sales-form overflow, and reverify original audit events and saved content; chain intact with 19 events after additional checks.
