# 🐾 Amigão Pet — Modelo de Petshop Integrado com Chatbot & Facebook

Projeto modelo mobile-first desenvolvido para o repositório `https://github.com/QuartodasIdeias/quartopet.git` com hospedagem gratuita pronta para o **Render**.

> **Aviso de Loja Modelo:** Este sistema é uma loja modelo demonstrativa. Nenhum produto está sendo vendido de fato e não há entrega física.

## Principais Recursos
- **E-commerce Modelo** organizado por tipo de produto (*Rações & Nutrição*, *Banho & Higiene*, *Medicamentos & Saúde*, *Brinquedos*, *Acessórios & Conforto*, *Linha Criação & Rural*) com marcadores por animal (*Cães*, *Gatos*, *Aves*, *Roedores*, *Peixes*, *Animais de Criação*).
- **Agendamento Completo** (Veterinário, Banho, Tosa, Vacinação e Orientação Rural) com trava automática contra conflito de horários e cálculo por porte do animal.
- **Blog Pet & Legislação** com artigos sobre guarda responsável, transporte e manejo rural.
- **Área do Cliente** com cadastro de Pets e vitrine de recomendações personalizadas.
- **Painel Administrativo & RBAC** com conta **Admin Master** que cria contas de equipe e concede/revoga privilégios com guardrails anti-caos.
- **Chatbot Omnichannel (Site + Facebook Messenger)** integrado à API do **Grok (xAI)** com fallback por regras e funil obrigatório: `Redes Sociais → Site → Compra/Agendamento → Dados para Remarketing`.
- **Validação Estrita** no frontend (máscaras que bloqueiam letras em campos numéricos e limitam dígitos exatos) e no backend (Zod + dígitos verificadores de CPF).

## Deploy Gratuito no Render
1. Conecte o repositório `https://github.com/QuartodasIdeias/quartopet.git` no **Render** usando **New → Blueprint** (o arquivo `render.yaml` já cria o Web Service gratuito + PostgreSQL gratuito).
2. Nas variáveis de ambiente do serviço no Render:
   - `SITE_URL`: URL final do seu app no Render (ex.: `https://amigao-pet.onrender.com`).
   - `XAI_API_KEY` *(opcional)*: Sua chave da xAI para respostas via Grok (sem ela, o bot usa o motor de regras local).
   - `FB_PAGE_ACCESS_TOKEN` *(opcional)*: Token da sua Página do Facebook para responder automaticamente no Messenger.
3. No painel da Meta for Developers (Messenger Webhook), aponte o Callback URL para:
   - `https://SEU-APP.onrender.com/api/webhooks/facebook-webhook`
   - Verify Token: valor da variável `FB_VERIFY_TOKEN`.

## Contas de Demonstração (Seed Automático)
- **Administrador Master:** `admin@amigaopet.com.br` / `AmigaoAdmin#2026`
- **Cliente Modelo:** `cliente@amigaopet.com.br` / `Cliente@2026`
