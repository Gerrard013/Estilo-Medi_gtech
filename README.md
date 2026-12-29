# NATIVA SUCOS NATURAIS — primeira versão mobile-first

Projeto em desenvolvimento no branch `nativa-mobile-first`, separado do site original de Emilly Cristina.

## Rodar localmente
- Node.js 20+
- `npm start`
- Abrir http://localhost:8080

## Configuração necessária
No Railway, configure as variáveis:
- `NATIVA_WHATSAPP`: telefone comercial em formato internacional, somente números (ex.: 55 + DDD + número).
- `NATIVA_INSTAGRAM`: URL pública do Instagram.

## Cardápio
O arquivo `products.json` começa vazio propositalmente. Não foram inventados sabores, ingredientes ou preços. Cada produto pode ser cadastrado em JSON com:
`id, name, category, description, price, image_url, active`.
Exemplo estrutural (substituir por dados reais antes de publicar):
`{"id":"sku-001","name":"NOME REAL","category":"CATEGORIA","description":"DESCRIÇÃO REAL","price":0,"image_url":"/assets/produto.webp","active":true}`

## Escopo desta entrega
- Abertura de marca cinematográfica e responsiva.
- Página única com apresentação, cardápio integrado e contato.
- Cardápio carregado a partir de endpoint JSON, inicialmente vazio.
- Carrinho funcional no navegador, alteração de quantidades, subtotal e total.
- Fechamento por WhatsApp com mensagem formatada, sem simular pagamento.
- Layout mobile-first, acessibilidade básica e respeito a movimento reduzido.

## Ainda necessário antes de produção
- Aplicar o arquivo oficial da logo fornecido pela marca em `/assets/logo-nativa.png` e substituir o lettering temporário.
- Receber o catálogo real (nomes, ingredientes, tamanhos, preços e fotos).
- Configurar WhatsApp e Instagram no Railway.
- Construir e conectar autenticação administrativa, banco PostgreSQL e armazenamento de fotos. O painel administrativo ainda não está implementado nesta versão; não usar como sistema de produção de gestão.
- Testar a versão implantada em iPhone e Android e validar o fluxo real com o número comercial.
- Revisar imagens externas e substituir por fotografias próprias/licenciadas da Nativa.

## Publicação
Não publicar no domínio de produção nem substituir o site existente até a aprovação visual, configuração das credenciais e testes completos.
