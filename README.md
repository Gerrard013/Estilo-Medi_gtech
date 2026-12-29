# Nativa's Sucos — mobile-first

Branch isolada: `nativa-mobile-first`. A branch principal e o site original não são substituídos por esta implementação.

## Funcionalidades
- Loja mobile-first, catálogo conectado ao PostgreSQL e carrinho no navegador.
- Pedido montado e enviado ao WhatsApp para confirmação; não processa pagamento.
- Painel administrativo em `/admin`, responsivo, com login por senha, cadastro/edição/ativação/exclusão de produtos.
- Sessão assinada HMAC, cookie HttpOnly/SameSite=Strict, limitação básica de tentativas e consultas SQL parametrizadas.
- Endpoint de saúde `/health`.

## Requisitos de produção (Railway)
1. Criar/associar PostgreSQL ao serviço e disponibilizar `DATABASE_URL`.
2. Configurar `SESSION_SECRET` com pelo menos 32 caracteres aleatórios.
3. Configurar `ADMIN_PASSWORD` com pelo menos 12 caracteres, exclusiva e forte.
4. Configurar `NATIVA_WHATSAPP` com telefone comercial internacional apenas dígitos (55 + DDD + número).
5. Configurar `NATIVA_INSTAGRAM` com URL pública.
6. Deploy usa `npm start`; Node.js >=20. O schema é criado automaticamente na inicialização.

## Painel
Acessar `/admin` e entrar com `ADMIN_PASSWORD`. Clara pode cadastrar apenas os produtos, preços, descrições e imagens reais que aprovar. O painel não possui upload de arquivo: aceita URL HTTPS ou caminho local de imagem.

## Antes de abrir ao público
- Substituir o lettering temporário pela logo oficial aprovada e adicionar fotografias próprias/licenciadas.
- Cadastrar o cardápio real com ingredientes, tamanhos e preços confirmados pela Clara.
- Configurar todas as variáveis de ambiente e confirmar domínio.
- Testar em iOS/Android, pedidos, disponibilidade, acessibilidade, segurança e restauração do banco.
- Revisar texto legal/privacidade e operação de entrega/retirada.

## Segurança e limites
Não commitar .env, credenciais, dados de clientes ou segredos. Esta versão não salva pedidos nem dados pessoais no banco, não cobra online e não calcula taxa/prazo de entrega. O checkout encaminha o resumo pelo WhatsApp para confirmação humana. Não publicar antes de preencher os dados oficiais e validar o deploy.
