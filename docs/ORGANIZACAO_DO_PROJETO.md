# Organização do projeto Roda no Lucro Motoboy

## Identidade
- Repositório exclusivo: `Kekell07/roda-no-lucro-motoboy`
- Aplicativo: Roda no Lucro Motoboy
- Plataforma: PWA empacotado para Android com Capacitor
- Backend Supabase exclusivo: projeto `roda-no-lucro`, ref `cbhufhyolnxdbfsdjudo`, região `sa-east-1`
- URL do backend: `https://cbhufhyolnxdbfsdjudo.supabase.co`
- Callback de autenticação: `rodanolucro://auth/callback`

## Estrutura atual
- `index.html`: estrutura principal da interface web.
- `style.css`: estilos da interface.
- `app.js`: lógica principal do aplicativo e configuração pública do backend Roda no Lucro.
- `manifest.webmanifest`: identidade e instalação PWA.
- `sw.js`: service worker e suporte offline.
- `icon.svg`: ícone do aplicativo.
- `capacitor.config.json`: configuração do Capacitor.
- `package.json`: dependências e scripts Node.
- `supabase/migrations/`: histórico versionado do esquema exclusivo do backend.
- `.github/workflows/`: automações de build e backup.
- `docs/`: documentação técnica, decisões, operação e histórico.

## Separação obrigatória
1. Não colocar código, telas, banco, credenciais ou documentação do Nossa Casa neste repositório.
2. Não reutilizar o projeto Supabase, tabelas ou credenciais do Nossa Casa.
3. Não trocar o callback `rodanolucro://auth/callback` pelo deep link de outro aplicativo.
4. Não versionar tokens privados, chaves de pagamento ou segredos de produção.
5. Recursos Premium só podem ser liberados após confirmação confiável no backend.
6. Dados locais de corridas continuam no aparelho. A autenticação não sincroniza o histórico entre aparelhos nesta versão.
7. Alterações na estrutura dos arquivos da raiz exigem atualização e validação do workflow Android.

## Backend atual
- Tabelas isoladas: `public.rnl_entitlements` e `public.rnl_pix_payments`.
- RLS habilitado nas duas tabelas; cada usuário autenticado pode ler somente seus próprios registros.
- Edge Functions implantadas: `rnl-create-pix` (JWT obrigatório) e `rnl-pagbank-webhook` (webhook público que confirma o pedido consultando o PagBank).
- Migração aplicada: `20261217034516_rnl_auth_and_pix_foundation`.
- O segredo privado `PAGBANK_ACCESS_TOKEN` ainda precisa ser configurado no projeto novo para habilitar pagamentos Sandbox.
- Configurar o callback nas URLs permitidas do Supabase Auth. Para envio confiável de e-mails fora dos limites de teste, configurar SMTP próprio.
- Contas de usuário não foram copiadas do backend anterior. O novo projeto começa com autenticação separada; usuários deverão criar conta novamente.

## Publicação e validação
- Workflow Android: `.github/workflows/android-apk.yml`
- O workflow prepara os arquivos web, gera o bundle, sincroniza o Capacitor e compila APK debug.
- Workflow de backup: `.github/workflows/backup.yml`
- Validar cálculos de custos, persistência local, exportação, backup, cadastro, login, recuperação e pagamentos Sandbox antes de publicar.

## Documentos de referência
- `README.md`: recursos, monetização e privacidade.
- `LEIA-ME.txt`: instruções resumidas existentes.
- `docs/ORGANIZACAO_DO_PROJETO.md`: convenções de estrutura e separação.
