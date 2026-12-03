## Identificação da Equipe

Disciplina: Programação para Dispositivos Móveis
Período: 2026.2
Projeto: Gaveta Digital

| Nome completo | Matrícula | Turma | Turno | GitHub |
|---|---|---|---|---|
| Cauan Ricardo Ribeiro | 569566 | [(T01A)](https://classroom.google.com/c/ODc1MTg5NDM5OTI5) | Tarde | [@cauanrricardo](https://github.com/cauanrricardo) |
| Clidenor Lopes Martins Filho | 566434 | T02A | Noite | [@ClidenorFilho](https://github.com/ClidenorFilho) |
| João Vitor Rodrigues | 567428 | T02A | Noite | [@Joao-Vitor-Rd](https://github.com/Joao-Vitor-Rd) |
| Maria José Pinho Barros | 556324 | T02A | Noite | [@dev-mariab](https://github.com/dev-mariab) |
| Radlei Eugenio Doroth | 568379 | [(T01A)](https://classroom.google.com/c/ODc1MTg5NDM5OTI5) | Tarde | [@radleidoroth](https://github.com/radleidoroth) |

<p>
  <a href="https://github.com/gaveta-digital/gaveta-digital-api/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/gaveta-digital/gaveta-digital-api/actions/workflows/ci.yml/badge.svg?branch=develop"></a>
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-Sequelize-003B57?style=flat-square&logo=sqlite&logoColor=white">
  <img alt="IA" src="https://img.shields.io/badge/IA-Groq-F55036?style=flat-square&logo=groq&logoColor=white">
  <img alt="Expo" src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=flat-square&logo=expo&logoColor=white">
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=black">
  <img alt="Testes" src="https://img.shields.io/badge/Testes-Jest-C21325?style=flat-square&logo=jest&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white">
</p>

### Sumário

1. [Identificação da Equipe](#identificação-da-equipe)
2. [Descrição do projeto](#descrição-do-projeto)
3. [API REST](#api-rest)
4. [Aplicação mobile](#aplicação-mobile)
5. [Organização Git](#organização-git)

---

### Descrição do projeto

MEIs e profissionais autônomos acumulam recibos, notas fiscais e boletos ao longo do mês: papel na gaveta, fotos soltas no celular, notas perdidas no e-mail. Na hora do imposto de renda ou de enviar tudo ao contador, precisam digitar cada gasto numa planilha, e muitas despesas acabam esquecidas ou mal categorizadas.

O **Gaveta Digital** é um aplicativo em que o usuário fotografa o comprovante e uma IA preenche estabelecimento, data, valor e categoria, escolhendo entre as categorias do próprio usuário. O usuário confere e corrige os dados numa tela de revisão, e tudo fica salvo num histórico organizado, com busca, filtro por categoria e resumo dos gastos do mês.

**Caso de uso:** João, mecânico autônomo, compra uma câmara de ar e um kit de remendo numa loja de pneus. Ainda no balcão, fotografa o recibo no app. Em poucos segundos aparecem o nome da loja, a data, R$ 150,50 e uma categoria sugerida. Ele confirma ou corrige e salva. No fim do mês, abre o resumo e vê quanto gastou em cada categoria, sem procurar papel nenhum.

**Funcionalidades implementadas:**
- Cadastro e login, com o usuário mantido conectado ao reabrir o app
- Captura do comprovante pela câmera ou pela galeria, com extração automática dos dados pela IA
- Revisão e correção dos dados antes de salvar, com campo de observações
- Lista de comprovantes com resumo do mês, busca e filtro por categoria
- Resumo dos gastos do mês por categoria
- Detalhe do comprovante com a foto original, edição e exclusão
- Gerenciamento das categorias próprias de cada usuário (a IA passa a considerar uma categoria nova na leitura seguinte)
- Perfil com edição do nome
- Registro dos tokens consumidos pela IA em cada leitura, consultável pela API

Documentação completa: [`docs/VISAO-GERAL-PROJETO.md`](docs/VISAO-GERAL-PROJETO.md) e [`docs/REGRAS-DE-NEGOCIO.md`](docs/REGRAS-DE-NEGOCIO.md).

---

### API REST

**Tecnologias:** Node.js 22, Express, Sequelize + SQLite, JWT e bcrypt, Zod (validação), Multer (upload de imagens), Groq (IA com leitura de imagem, API no formato da OpenAI), Swagger, Jest + Supertest, Docker / Docker Compose e GitHub Actions.

**Execução:**

Pré-requisitos: Node.js 22 (ou Docker) e uma chave gratuita do Groq, gerada em https://console.groq.com/keys.

1. Entre na pasta da API e crie o `.env` a partir do exemplo:

```bash
cd api
cp .env.example .env          # no PowerShell: Copy-Item .env.example .env
```

2. Preencha as variáveis:

| Variável | Descrição |
|---|---|
| `PORT` | Porta da API (padrão `8080`) |
| `NODE_ENV` | `development` sincroniza as tabelas do banco ao iniciar |
| `DB_DIALECT` / `DB_STORAGE` | Banco SQLite e o caminho do arquivo |
| `JWT_SECRET` | Chave usada para assinar os tokens de login |
| `IA_API_KEY` | Chave da API do Groq |
| `IA_BASE_URL` | Endereço da API de IA (padrão `https://api.groq.com/openai/v1`) |
| `IA_MODELOS` | Modelos em ordem de preferência, separados por vírgula (padrão `qwen/qwen3.8-27b`) |

3. Suba a API:

```bash
docker compose up --build      # com Docker; banco e imagens ficam no volume sqlite-data

npm install && npm run dev     # ou localmente, com recarregamento automático
```

A API responde em `http://localhost:8080`, com a rota de saúde `/api/teste`. A documentação interativa (Swagger) fica em `/api-docs`: faça login em `POST /login`, copie o `token` e clique em **Authorize**.

4. Testes: `npm test`. Os testes de integração usam banco e uploads temporários, e a IA é simulada. Estratégia e cenários em [`docs/TEST-PLAN.md`](docs/TEST-PLAN.md).

**Entidades:**

| Entidade | Atributos principais |
|---|---|
| Usuario | id, nome, email, senha (somente hash) |
| Categoria | id, nome, usuarioId |
| Comprovante | id, estabelecimento, data, valor, observacoes, imagemUrl (referência interna), usuarioId, categoriaId |
| UsoIA | id, usuarioId, comprovanteId (opcional), modelo, tokensEntrada, tokensSaida, tokensTotal, duracaoMs, resultado (`sucesso`, `ilegivel` ou `erro`) |

**Endpoints:** todas as rotas usam o prefixo `/api`. As rotas com "Sim" na coluna Token exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Token | Finalidade |
|---|---|---|---|
| POST | `/usuarios` | Não | Cadastra o usuário e cria as 6 categorias iniciais |
| POST | `/login` | Não | Autentica e retorna o token JWT (válido por 7 dias) |
| GET | `/usuarios/me` | Sim | Consulta o próprio perfil (`id`, `nome` e `email`) |
| PATCH | `/usuarios/me` | Sim | Edita o próprio nome |
| GET | `/categorias` | Sim | Lista as categorias do usuário |
| POST | `/categorias` | Sim | Cria categoria |
| PUT | `/categorias/:id` | Sim | Renomeia categoria (exceto "Outros") |
| DELETE | `/categorias/:id` | Sim | Exclui categoria sem comprovantes (exceto "Outros") |
| POST | `/comprovantes` | Sim | Envia a foto (`multipart/form-data`, campo `imagem`); a IA extrai os dados e o comprovante é salvo |
| GET | `/comprovantes` | Sim | Lista os comprovantes do usuário (`pagina`, `limite`, `categoriaId`, `busca`) |
| GET | `/comprovantes/resumo` | Sim | Total, quantidade e gastos por categoria de um mês (`mes=YYYY-MM`) |
| GET | `/comprovantes/:id` | Sim | Detalha um comprovante |
| PATCH | `/comprovantes/:id` | Sim | Edita só os campos enviados |
| DELETE | `/comprovantes/:id` | Sim | Exclui o comprovante e sua imagem |
| GET | `/comprovantes/:id/imagem` | Sim | Retorna a imagem, só para o dono |
| GET | `/uso-ia` | Sim | Consumo de tokens da IA: totais, soma por modelo e as 10 últimas tentativas |

Exemplo — login:

```http
POST /api/login
Content-Type: application/json

{ "email": "joao@email.com", "senha": "Senha123" }
```

```json
200 OK
{
  "status": "sucesso",
  "data": {
    "usuario": { "id": "…", "nome": "João Silva", "email": "joao@email.com" },
    "token": "eyJhbGciOi…"
  }
}
```

Exemplo — envio de comprovante (`POST /api/comprovantes`, `multipart/form-data` com o campo `imagem`):

```json
201 Created
{
  "id": "…",
  "estabelecimento": "Barrichello Pneus Senna",
  "data": "2026-09-30",
  "valor": 150.5,
  "observacoes": null,
  "categoriaId": "…"
}
```

Exemplo — edição parcial (`PATCH /api/comprovantes/:id`):

```json
{ "valor": 152.9, "observacoes": "Peças do carro do cliente Pedro" }
```

Exemplo — resumo do mês (`GET /api/comprovantes/resumo?mes=2026-11`):

```json
200 OK
{
  "mes": "2026-11",
  "total": 274.8,
  "quantidade": 4,
  "porCategoria": [
    { "categoriaId": "…", "nome": "Material", "total": 145, "quantidade": 1 },
    { "categoriaId": "…", "nome": "Alimentação", "total": 105.9, "quantidade": 2 }
  ]
}
```

**Validações:**

| Situação | Resposta |
|---|---|
| Campo ausente, tipo errado ou fora do limite | `400` |
| Sem token ou token inválido | `401` |
| Acesso a dado de outro usuário | `403` |
| Recurso inexistente | `404` |
| E-mail ou categoria duplicados | `409` |
| Imagem acima de 10 MiB | `413` |
| Formato de imagem não suportado (aceita JPEG, PNG e WebP) | `415` |
| Imagem ilegível pela IA (o comprovante não é criado) | `422` |
| IA indisponível após as tentativas | `503` |

Erros seguem o formato `{ "erro": "mensagem para o usuário" }`. Regras completas em [`docs/REGRAS-DE-NEGOCIO.md`](docs/REGRAS-DE-NEGOCIO.md).

**Persistência:** banco SQLite gerenciado pelo Sequelize, no arquivo definido em `DB_STORAGE`. As imagens ficam num armazenamento privado da API, acessível só pela rota autenticada. No Docker, banco e imagens ficam no volume `sqlite-data`.

---

### Aplicação mobile

**Protótipo:** [Figma — Gaveta Digital](https://www.figma.com/design/EK3DWo4GZUesKuCitrI8Vq/GavetaDigital?node-id=0-1&t=3MUQBYzFg52aRHla-1). Telas, navegação e decisões em [`docs/PROTOTIPO.md`](docs/PROTOTIPO.md).

**Tecnologias:** Expo SDK 58 (React Native 0.88), JavaScript, Expo Router, axios, expo-secure-store, expo-camera, expo-image-picker e Jest + Testing Library.

**Telas implementadas:**

| Tela | O que faz | Endpoints |
|---|---|---|
| Login e Cadastro | Validação por campo; a sessão continua salva ao reabrir o app | `POST /login`, `POST /usuarios` |
| Lista de comprovantes | Resumo do mês, busca, filtro por categoria e atualização ao puxar a lista | `GET /comprovantes`, `GET /comprovantes/resumo`, `GET /categorias` |
| Resumo do mês | Gastos por categoria em barras, com navegação entre meses | `GET /comprovantes/resumo` |
| Captura e Processando | Câmera ou galeria; envia a foto e aguarda a leitura da IA | `POST /comprovantes` |
| Revisão | Confere e corrige os dados extraídos; salvar ou descartar | `PATCH` e `DELETE /comprovantes/:id` |
| Detalhe | Foto original, dados, edição e exclusão | `GET`, `PATCH` e `DELETE /comprovantes/:id`, `GET /comprovantes/:id/imagem` |
| Categorias | Lista, cria, renomeia e exclui ("Outros" é protegida) | `GET`, `POST`, `PUT` e `DELETE /categorias` |
| Perfil | Nome, e-mail, edição do nome e saída da conta | `GET` e `PATCH /usuarios/me` |

**Execução:**

1. Suba a API (veja "Execução" em API REST) e descubra o IPv4 do computador na rede local (`ipconfig` no Windows, `ip addr` no Linux, `ipconfig getifaddr en0` no macOS). O celular precisa estar na mesma rede Wi-Fi.
2. Entre na pasta do app, crie o `.env` e aponte para a API:

```bash
cd mobile
cp .env.example .env          # no PowerShell: Copy-Item .env.example .env
# edite o .env: EXPO_PUBLIC_API_URL=http://SEU-IPV4:8080
npm install
npx expo start
```

3. Escaneie o QR Code com o **Expo Go** (SDK 58) no iPhone ou no Android.
4. Testes do app: `npm test`, dentro de `mobile/`.

**API e app juntos com Docker:** na raiz do repositório, com o `api/.env` preenchido (`IA_API_KEY` e `JWT_SECRET`):

```bash
HOST_IP=SEU-IPV4 docker compose up --build                                      # Linux/macOS
powershell -ExecutionPolicy Bypass -File .\scripts\start-docker.ps1             # Windows: detecta o IPv4
```

A API fica em `http://SEU-IPV4:8080` e o Expo em `http://SEU-IPV4:8081`; escaneie o QR Code exibido no terminal.

**Estrutura do app:** `app/` (telas e rotas do Expo Router), `src/services/` (chamadas à API), `src/context/` (sessão), `src/components/` (componentes reutilizáveis), `src/utils/` (validações e formatação) e `src/theme/` (cores e tipografia do protótipo). Detalhes em [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md), seção 0.

---

### Organização Git

**main:** versão estável e entregável do projeto; recebe apenas merges de `develop`.
**develop:** integração das funcionalidades em desenvolvimento; recebe os pull requests das branches de tarefa, com revisão e CI obrigatórios.
**feature/\*:** uma branch por tarefa, como `feature/api-uso-ia` e `feat/mobile-telas-login-e-cadastro`. Correções usam `fix/*` e documentação usa `docs/*`.

Fluxo, padrão de commits e pull requests em [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md). Integração contínua em [`docs/CI.md`](docs/CI.md).

**Contribuições:**

| Integrante | Etapa 1 — API | Etapa 2 — Aplicativo |
|---|---|---|
| Cauan Ricardo Ribeiro | Integração com IA ([#43](https://github.com/gaveta-digital/gaveta-digital-api/pull/43), [#46](https://github.com/gaveta-digital/gaveta-digital-api/pull/46)), rota da imagem ([#44](https://github.com/gaveta-digital/gaveta-digital-api/pull/44)), camada Repository ([#39](https://github.com/gaveta-digital/gaveta-digital-api/pull/39)), Swagger ([#37](https://github.com/gaveta-digital/gaveta-digital-api/pull/37)), CI ([#17](https://github.com/gaveta-digital/gaveta-digital-api/pull/17)), Docker ([#18](https://github.com/gaveta-digital/gaveta-digital-api/pull/18)) e testes de integração ([#45](https://github.com/gaveta-digital/gaveta-digital-api/pull/45)) | Reorganização em `api/` e `mobile/` ([#72](https://github.com/gaveta-digital/gaveta-digital-api/pull/72)), troca para o Groq ([#83](https://github.com/gaveta-digital/gaveta-digital-api/pull/83)), registro de tokens da IA ([#89](https://github.com/gaveta-digital/gaveta-digital-api/pull/89)), tema visual ([#85](https://github.com/gaveta-digital/gaveta-digital-api/pull/85)), Captura e Processando ([#87](https://github.com/gaveta-digital/gaveta-digital-api/pull/87)), Revisão ([#97](https://github.com/gaveta-digital/gaveta-digital-api/pull/97)) e ajustes visuais ([#99](https://github.com/gaveta-digital/gaveta-digital-api/pull/99), [#100](https://github.com/gaveta-digital/gaveta-digital-api/pull/100)) |
| Clidenor Lopes Martins Filho | Cadastro, login e autenticação JWT ([#28](https://github.com/gaveta-digital/gaveta-digital-api/pull/28)) | Perfil na API e token de 7 dias ([#80](https://github.com/gaveta-digital/gaveta-digital-api/pull/80)), Login e Cadastro ([#90](https://github.com/gaveta-digital/gaveta-digital-api/pull/90)) e Perfil ([#92](https://github.com/gaveta-digital/gaveta-digital-api/pull/92)) |
| João Vitor Rodrigues | Setup do projeto ([#16](https://github.com/gaveta-digital/gaveta-digital-api/pull/16)) e models de Categoria e Comprovante ([#20](https://github.com/gaveta-digital/gaveta-digital-api/pull/20), [#29](https://github.com/gaveta-digital/gaveta-digital-api/pull/29)) | Base do app: navegação, sessão e cliente da API ([#76](https://github.com/gaveta-digital/gaveta-digital-api/pull/76)) e Detalhe do comprovante ([#98](https://github.com/gaveta-digital/gaveta-digital-api/pull/98)) |
| Maria José Pinho Barros | CRUD de Categoria ([#21](https://github.com/gaveta-digital/gaveta-digital-api/pull/21)) e protótipo no Figma ([#42](https://github.com/gaveta-digital/gaveta-digital-api/pull/42)) | Protótipo da Etapa 2 ([#75](https://github.com/gaveta-digital/gaveta-digital-api/pull/75)) e tela de Categorias ([#91](https://github.com/gaveta-digital/gaveta-digital-api/pull/91)) |
| Radlei Eugenio Doroth | CRUD de Comprovante ([#31](https://github.com/gaveta-digital/gaveta-digital-api/pull/31)) | Filtro, busca e resumo na API ([#77](https://github.com/gaveta-digital/gaveta-digital-api/pull/77)), Lista de comprovantes ([#78](https://github.com/gaveta-digital/gaveta-digital-api/pull/78)) e Resumo do mês ([#79](https://github.com/gaveta-digital/gaveta-digital-api/pull/79)) |

Histórico completo: [pull requests](https://github.com/gaveta-digital/gaveta-digital-api/pulls?q=is%3Apr+is%3Amerged) e [commits por integrante](https://github.com/gaveta-digital/gaveta-digital-api/graphs/contributors).
