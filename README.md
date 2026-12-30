# Nativa Experience

Node 22+, PostgreSQL, npm install, npm run check, npm start. Produção em nativa-mobile-first. Raiz pública, /business (também /admin), /master. Mesma origem e cookie, use perfis de navegador distintos para sessões simultâneas.

## Manual da Clara

1. Abra /business. Use empresa nativa e deixe o usuário vazio para usar a senha da titular cadastrada no Railway. Para conta nominal use o identificador e a senha atribuídos pela G Tech. Nunca envie senha em mensagem pública. Ao terminar clique em Sair.
2. Em Loja e entrega, preencha WhatsApp com 55, DDD e número, Instagram sem link, endereço e horários. Habilite retirada ou entrega, confira taxa e mínimo em reais. Salve e confira a loja em outra aba atualizada.
3. Em Sabores, edite uma prévia ou crie produto. Informe ingredientes reais, ordem crescente, categoria e uma opção por linha no formato volume = preço. Use os valores de venda aprovados. Confira nome, foto, texto e cor na prévia. Foto quadrada JPEG, PNG ou WebP de até 2 MB. Uma foto própria substitui a composição ilustrativa. Marque a aprovação e salve para liberar. Sem aprovação os 12 originais voltam à prévia ilustrativa, os demais ficam ocultos. Arquivar remove da vitrine sem apagar registros.
4. Em Pedidos, atualize, abra cada número e confira os dados com o cliente. Recebido não significa mensagem enviada nem pagamento. Avance só após confirmação, depois preparação, pronto e entregue. Cancelamentos e entregas são finais. São exibidos até 300 pedidos recentes. Visualizações contam carregamentos e não pessoas únicas.
5. Antes de divulgar, confira no celular a embalagem e os dados reais. Restrinja acesso a nomes, telefones e endereços à equipe necessária. Defina prazo de retenção e atendimento a solicitações de privacidade.

## Operação G Tech

Em /master use a senha Master do serviço. Cadastre empresa, contrato, plano e tolerância. Use Usuário para criar ou substituir acesso nominal, ou revogar. Operator gerencia pedidos, admin também altera catálogo e loja. Registrar pagamento exige comprovante externo e referência única, sem cobrança automática. O vencimento é atualizado manualmente. Suspensão manual requer motivo e contrato encerrado ou em atraso após tolerância. A vitrine pública deste serviço atende somente nativa.

Configure DATABASE_URL pela referência privada do Postgres, SESSION_SECRET aleatório com pelo menos 32 caracteres, ADMIN_PASSWORD e MASTER_PASSWORD diferentes com 12 ou mais caracteres e NODE_ENV=production. Para invalidar todas as sessões rotacione SESSION_SECRET. Não versionar valores. Credenciais nominais usam scrypt. Segurança adicional recomendada para Master com MFA externo antes de ampliar a operação.

## Recuperação

001.sql é aditivo e idempotente. Nenhuma tabela anterior é alterada. Dados legados não são importados automaticamente. Antes de migrar, exportar com pg_dump -Fc usando PGHOST, PGUSER, PGPASSWORD, PGDATABASE e PGPORT em ambiente protegido. Criptografar a cópia, armazenar fora do serviço e testar pg_restore --no-owner --exit-on-error em banco vazio. Programar cópias periódicas e verificar restauração. Para reversão, selecionar o último deploy saudável no Railway ou reverter os commits desta entrega na branch, preservando ne_*. Base anterior f5042488a69a3852a8f5c9dee762a3a4f99c643d teve falha de build, não presumir saudável. Conferir /health, catálogo e acessos antes de retomar pedidos.
