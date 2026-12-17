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
- Cadastro e login por e-mail e opção de autenticação Google.
- Confirmação de e-mail, mostrar/ocultar senha e recuperação de senha.
- Conta gratuita para todos; recursos Premium liberados somente após confirmação de compra e vinculados à conta.
- Sincronização de histórico, configurações, turno ativo e exclusões entre aparelhos, mantendo cópia local para uso offline.

## Backend exclusivo
- Supabase: projeto `roda-no-lucro` (ref `cbhufhyolnxdbfsdjudo`), separado do backend Nossa Casa.
- Migração versionada em `supabase/migrations/`; Edge Functions versionadas em `supabase/functions/`.
- As tabelas Premium, Pix e dados sincronizados têm RLS habilitado e acesso limitado aos registros do próprio usuário.
- A tabela `rnl_user_data` guarda o snapshot sincronizado por usuário. O aparelho mantém a cópia local e envia alterações quando há conexão.
- A migração `20261217041000_rnl_cloud_user_data_sync.sql` cria a tabela de sincronização.
- Adicionar `rodanolucro://auth/callback` às Redirect URLs permitidas no Supabase Auth.
- Para login Google, habilitar Google em Authentication > Providers no Supabase, criar OAuth Client ID/Secret no Google Cloud e cadastrar o callback do Supabase como URI de redirecionamento autorizado. O botão do app depende dessas credenciais e da configuração do provedor.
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
Os fechamentos, configurações, turno ativo e exclusões são mantidos localmente e sincronizados com Supabase quando o usuário está conectado. Ao entrar em outro aparelho com a mesma conta, o aplicativo recupera o snapshot mais recente. O acesso aos dados é protegido por RLS. O uso offline continua disponível; alterações pendentes são sincronizadas quando a conexão retorna. Faça backups periódicos.


## Planos e publicidade (em preparação)
- Plano Grátis: recursos essenciais e publicidade em banner discreto, somente após integração e aprovação do SDK.
- Plano Premium: experiência sem anúncios.
- Premium: R$ 14,90 em pagamento único. A compra ainda não está habilitada. Não há desbloqueio local/falso; o acesso deverá depender de validação segura do pagamento e ficar associado à conta.
- Nenhum anúncio intersticial, pop-up ou anúncio sobreposto deve ser usado.
- Antes de ativar anúncios: criar conta AdMob, cadastrar o app, configurar consentimento e política de privacidade, inserir App ID e unidade de anúncio reais, e testar com IDs oficiais de teste.
- Antes de comercializar a previsão do tempo, confirmar licença comercial do fornecedor de dados meteorológicos.

## Backups
Criar um ZIP completo do repositório a cada atualização importante e anexá-lo à conversa com versão/data e commit correspondente.
