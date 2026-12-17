# Roda no Lucro Motoboy

Aplicativo para motoboys acompanharem faturamento, custos operacionais e lucro líquido por turno.

## Recursos incluídos
- Cálculo de gasolina, óleo e manutenção por quilômetro.
- Histórico diário e resumo mensal.
- Fechamento pronto para compartilhar no WhatsApp.
- Exportação CSV e backup JSON.
- Configurações editáveis para cada moto.
- Funcionamento offline após o primeiro carregamento.
- Tela comercial com planos Grátis e Premium.
- Cadastro e login por e-mail independentes do app Nossa Casa.
- Confirmação de senha, mostrar/ocultar senha e recuperação de senha.
- Estrutura isolada para restaurar o Premium pela conta do usuário.

## Backend exclusivo
- Supabase: projeto `roda-no-lucro` (ref `cbhufhyolnxdbfsdjudo`), separado do backend Nossa Casa.
- Migração versionada em `supabase/migrations/`; Edge Functions versionadas em `supabase/functions/`.
- As tabelas Premium e Pix têm RLS habilitado e leitura limitada aos registros do próprio usuário.
- Antes de testar cadastro por e-mail, adicionar `rodanolucro://auth/callback` às Redirect URLs permitidas no Supabase Auth e configurar SMTP próprio para entrega confiável.
- O segredo privado `PAGBANK_ACCESS_TOKEN` precisa ser cadastrado no projeto novo para ativar o Pix Sandbox.
- As contas antigas não foram copiadas; a autenticação nova começa separada.

## Compilação Android
O workflow está em `.github/workflows/android-apk.yml`. Abra a aba **Actions** no GitHub para acompanhar a compilação e baixar o artefato `roda-no-lucro-motoboy-apk-debug` quando a execução terminar.

## Monetização
- Premium de R$ 14,90 em pagamento único, via Pix PagBank em ambiente Sandbox.\n- Grátis: iniciar/encerrar turno manualmente, calcular custos, salvar fechamentos e consultar resumo mensal.\n- Premium: leitura de hodômetro por foto, exportação CSV e backup dos dados.
- Edge Functions `rnl-create-pix` e `rnl-pagbank-webhook` implantadas no Supabase.
- O webhook consulta o pedido diretamente no PagBank antes de liberar o Premium; o cliente não consegue conceder Premium alterando dados locais.
- Para ativar os testes, configurar o segredo `PAGBANK_ACCESS_TOKEN` no Supabase com uma credencial Sandbox. A integração permanece em Sandbox até autorização explícita para produção.
- O fluxo de Pix ainda precisa de teste real no Sandbox, incluindo confirmação automática e restauração em outro aparelho.
- Para publicação na Play Store, revisar a política de pagamentos digitais e decidir a integração Google Play Billing antes de habilitar Pix na versão distribuída pela loja.

## Dados e privacidade
Os fechamentos e configurações continuam armazenados localmente no aparelho. A conta Roda no Lucro usa Supabase Auth e é separada das tabelas do Nossa Casa. O login permite associar a futura compra Premium à conta, mas não sincroniza o histórico de corridas entre aparelhos nesta etapa. Faça backups periódicos.


## Planos e publicidade (em preparação)
- Plano Grátis: recursos essenciais e publicidade em banner discreto, somente após integração e aprovação do SDK.
- Plano Premium: experiência sem anúncios.
- Premium: R$ 14,90 em pagamento único. A compra ainda não está habilitada. Não há desbloqueio local/falso; o acesso deverá depender de validação segura do pagamento e ficar associado à conta.
- Nenhum anúncio intersticial, pop-up ou anúncio sobreposto deve ser usado.
- Antes de ativar anúncios: criar conta AdMob, cadastrar o app, configurar consentimento e política de privacidade, inserir App ID e unidade de anúncio reais, e testar com IDs oficiais de teste.
- Antes de comercializar a previsão do tempo, confirmar licença comercial do fornecedor de dados meteorológicos.

## Backups
Criar um ZIP completo do repositório a cada atualização importante e anexá-lo à conversa com versão/data e commit correspondente.
