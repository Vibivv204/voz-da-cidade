# Voz da Cidade — projeto escolar

Portal demonstrativo de participação cidadã para registrar problemas de infraestrutura, acessibilidade e conservação urbana.

## O que está incluído

- Interface responsiva com visual institucional.
- Cadastro e login por e-mail.
- Envio de publicações com foto opcional.
- Publicações entram como `pending` e só aparecem publicamente depois de aprovadas.
- Apoios da comunidade (um por conta em cada publicação).
- Painel de moderação para uma conta administradora.
- Filtros por categoria, situação e busca textual.
- Políticas de segurança (RLS) no Supabase.

## Importante

Este é um projeto escolar independente. Não representa a prefeitura, não é um canal oficial de atendimento e não garante que órgãos públicos recebam ou resolvam os registros. Para uso real com moradores, é necessário ter autorização, responsável adulto/organização mantenedora, moderação contínua, política de privacidade e revisão de segurança.

Não publique fotos que mostrem rostos identificáveis, placas de veículos, crianças, documentos, números de casas ou informações privadas. Peça aos usuários que fotografem somente o problema urbano.

## Como executar localmente

1. Descompacte a pasta.
2. Abra `index.html` no navegador para visualizar o modo de demonstração.
3. Para autenticação e dados compartilhados, configure o Supabase conforme abaixo.
4. Para melhor funcionamento, rode a pasta com um servidor local simples (por exemplo, a extensão Live Server no VS Code).

## Configurar o backend gratuito com Supabase

1. Um responsável/professor pode criar um projeto em https://supabase.com/.
2. No painel do projeto, abra **SQL Editor** e execute todo o conteúdo de `supabase.sql`.
3. Em **Project Settings > API**, copie a **Project URL** e a chave **anon/public**.
4. Cole esses valores em `config.js`.
5. Em **Authentication > URL Configuration**, adicione o endereço local/de hospedagem em Site URL e Redirect URLs.
6. Em **Authentication > Providers > Email**, configure a confirmação de e-mail conforme a necessidade do projeto.
7. Crie uma conta pelo site. Para transformar essa conta em moderadora, localize seu UUID em **Authentication > Users** e execute no SQL Editor:
   `update public.profiles set is_admin = true where id = 'UUID-DA-SUA-CONTA';`
8. Hospede os arquivos estáticos em um serviço como GitHub Pages, Netlify ou Vercel. Configure também a URL de produção no Supabase.

**Segurança:** nunca coloque a chave `service_role` no navegador, no GitHub ou neste projeto. Somente a chave `anon/public` deve aparecer em `config.js`. Não desative RLS. Antes de publicar para pessoas reais, peça a um professor/responsável para revisar políticas, moderação e privacidade.

## Estrutura

- `index.html` — estrutura da página e modais.
- `styles.css` — identidade visual e responsividade.
- `app.js` — autenticação, publicações, apoios e moderação.
- `config.js` — URL e chave pública do Supabase.
- `supabase.sql` — tabelas, permissões e armazenamento.
