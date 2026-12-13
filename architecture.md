# Arquitetura e direção visual — Mercantil Corte e Dobra

## Arquitetura

Site institucional mobile-first com HTML/CSS/JavaScript leves e um backend Node mínimo para envio direto do formulário via Gmail SMTP. O formulário envia a solicitação ao servidor, usa o endereço informado como Reply-To e nunca expõe credenciais ao navegador. Na prévia de desenvolvimento, os envios de teste vão para `laisbrme@gmail.com`; em produção o destinatário padrão é o e-mail comercial informado, salvo configuração explícita. O contato usa os telefones fornecidos e mapa incorporado do Google Maps; o site não armazena mensagens.

Estrutura: `index.html`, `styles.css`, `script.js`, `public/manus-routes.json`, `public/assets/`.

## Direção de design

- **Design Movement:** identidade industrial contemporânea, com clareza editorial e referências visuais ao desenho técnico e ao aço.
- **Princípios:** precisão sem frieza; conteúdo legível antes de ornamento; confiança por informações objetivas; ação de orçamento fácil em qualquer tela.
- **Paleta:** branco gelo `#F2F6F7` nas áreas antes azuis; textos carvão `#263746` para contraste; laranja segurança `#E8730C` para ações e detalhes, com branco e cinzas frios para contraste.
- **Layout:** narrativa em faixas horizontais com hero assimétrico, blocos de serviço simples, faixa de processo e contato em duas colunas; adaptação empilhada no mobile.
- **Assinaturas visuais:** linhas finas de desenho técnico, marcadores laranja de precisão e recortes diagonais discretos inspirados na marca enviada.
- **Interação:** rolagem suave, navegação de foco visível, chamadas telefônicas e e-mail clicáveis; animações curtas e respeitando `prefers-reduced-motion`.
- **Tipografia:** sistema sans-serif nativo, hierarquia de títulos robusta e corpo arejado para carregamento rápido.
- **Essência da marca:** fabricação de chapas e peças metálicas sob medida para pessoas e empresas que precisam transformar um desenho em peça pronta; personalidade direta, cuidadosa e resolutiva.
- **Tom de voz:** profissional, próximo e objetivo. Exemplos: “Seu desenho, feito em metal.” e “Conte o que você precisa; a gente conversa sobre o projeto.”
- **Marca:** manter o arquivo original da logo intacto; a cópia usada na página uniformiza apenas o fundo para `#F2F6F7`, preservando desenho e lettering.
- **Cor própria:** laranja segurança `#E8730C` como acento identificável.

## SEO

Uma página pública na rota `/`; conteúdo principal server/static-rendered em `index.html`. Como ainda não há domínio público oficial informado, não declarar canonical nem URLs OG absolutas inventadas. Sitemap/robots ficam a cargo da camada gerenciada até existir URL pública definitiva.
