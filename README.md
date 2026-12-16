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

## Compilação Android
O workflow está em `.github/workflows/android-apk.yml`. Abra a aba **Actions** no GitHub para acompanhar a compilação e baixar o artefato `roda-no-lucro-motoboy-apk-debug` quando a execução terminar.

## Monetização
Os planos são exibidos no aplicativo, mas compras e cobranças ainda não estão ativas. Antes da publicação comercial, integrar Google Play Billing, validação de compras e restauração de assinaturas.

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
