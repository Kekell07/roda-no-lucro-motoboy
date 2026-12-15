# Roda no Lucro Motoboy

Aplicativo para motoboys acompanharem faturamento, custos operacionais e lucro líquido por turno.

## Recursos incluídos
- Cálculo de gasolina, óleo e manutenção por quilômetro.
- Histórico diário e resumo mensal.
- Fechamento pronto para compartilhar no WhatsApp.
- Exportação CSV e backup JSON.
- Configurações editáveis para cada moto.
- Funcionamento offline após o primeiro carregamento.
- Tela comercial com planos Grátis, Pro e Diamante.

## Compilação Android
O workflow está em `.github/workflows/android-apk.yml`. Abra a aba **Actions** no GitHub para acompanhar a compilação e baixar o artefato `roda-no-lucro-motoboy-apk-debug` quando a execução terminar.

## Monetização
Os planos são exibidos no aplicativo, mas compras e cobranças ainda não estão ativas. Antes da publicação comercial, integrar Google Play Billing, validação de compras e restauração de assinaturas.

## Dados e privacidade
Os registros ficam armazenados localmente no aparelho. Não há conta nem sincronização em nuvem nesta versão. Faça backups periódicos.
