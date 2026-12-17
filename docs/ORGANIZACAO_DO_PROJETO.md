# Organização do projeto Roda no Lucro Motoboy

## Identidade
- Repositório exclusivo: `Kekell07/roda-no-lucro-motoboy`
- Aplicativo: Roda no Lucro Motoboy
- Plataforma: PWA empacotado para Android com Capacitor
- Backend e autenticação: configuração exclusiva do Roda no Lucro

## Estrutura atual
- `index.html`: estrutura principal da interface web.
- `style.css`: estilos da interface.
- `app.js`: lógica principal do aplicativo.
- `manifest.webmanifest`: identidade e instalação PWA.
- `sw.js`: service worker e suporte offline.
- `icon.svg`: ícone do aplicativo.
- `capacitor.config.json`: configuração do Capacitor.
- `package.json`: dependências e scripts Node.
- `.github/workflows/`: automações de build e backup.
- `docs/`: documentação técnica, decisões, operação e histórico.

## Por que os arquivos web permanecem na raiz
O workflow Android atual copia `index.html`, `style.css`, `manifest.webmanifest` e `icon.svg` diretamente da raiz para `www/`, e empacota `app.js`. Mover esses arquivos sem atualizar e testar o workflow quebraria a geração do APK. Portanto, a organização documental é feita em `docs/`, mantendo os caminhos de build estáveis.

## Regras para manter os projetos separados
1. Não colocar código, telas, banco, credenciais ou documentação do Nossa Casa neste repositório.
2. Não reutilizar o projeto Supabase, tabelas, deep links ou credenciais do Nossa Casa.
3. O esquema de callback deste app é `rodanolucro://auth/callback`; não usar o deep link do Nossa Casa.
4. Não versionar tokens privados, chaves de pagamento ou segredos de produção.
5. Recursos de Premium só podem ser liberados após confirmação confiável no backend.
6. Alterações na estrutura dos arquivos da raiz exigem atualização e validação do workflow Android.

## Publicação e validação
- Workflow Android: `.github/workflows/android-apk.yml`
- O workflow prepara os arquivos web, gera o bundle, sincroniza o Capacitor e compila APK debug.
- Workflow de backup: `.github/workflows/backup.yml`
- Validar cálculos de custos, persistência local, exportação, backup, login e recuperação antes de publicar.

## Documentos de referência
- `README.md`: recursos, monetização e privacidade.
- `LEIA-ME.txt`: instruções resumidas existentes.
- `docs/ORGANIZACAO_DO_PROJETO.md`: esta convenção de estrutura e separação.
