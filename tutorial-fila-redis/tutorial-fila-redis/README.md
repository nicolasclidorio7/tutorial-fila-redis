# Tutorial completo: Redis, Filas e JavaScript

Projeto de estudo baseado no tutorial [Redis, Filas e JavaScript](https://github.com/romulomenezesjr/tutorial-fila-redis).

O repositório reúne exemplos de estruturas de fila em JavaScript, Redis Lists, Sorted Sets, Streams, integração com Node.js, uma API de e-mails com workers, uma aplicação de extração de texto de PDFs e um exemplo com BullMQ.

## Requisitos

- Node.js 22 ou superior
- Docker Desktop (ou Redis instalado localmente)
- GitHub Codespaces é uma opção para desenvolver pelo navegador

> O GitHub armazena os arquivos, mas não executa o Redis sozinho. Para executar o projeto, abra um Codespace ou use um computador com Docker.

## Começando pelo Codespaces

1. Envie este projeto para um repositório GitHub.
2. Abra o repositório e clique em **Code > Codespaces > Create codespace on main**.
3. No terminal do Codespace, inicie o Redis:

```bash
docker compose up -d redis
```

4. Instale as dependências:

```bash
npm install
```

5. Confira a conexão:

```bash
npm run redis:ping
```

## Organização

```text
tutorial-fila-redis/
├── exemplos/
│   ├── fila-array.js
│   ├── fila-encadeada.js
│   ├── teste-filas.js
│   ├── comparar-filas.js
│   ├── redis-basico.js
│   ├── redis-list.js
│   ├── redis-prioridade-agendamento.js
│   └── redis-streams.js
├── projeto-emails/
│   ├── api.js
│   ├── fila-redis.js
│   ├── redis.js
│   └── worker.js
├── projeto-pdfs/
│   ├── api.js
│   ├── chaves.js
│   ├── redis.js
│   ├── worker.js
│   ├── monitor.js
│   └── public/index.html
├── bullmq/
│   ├── produtor.js
│   └── worker.js
├── docker-compose.yml
├── package.json
└── .env.example
```

## Parte 1 — Filas em JavaScript

Execute:

```bash
npm run filas
npm run comparar
```

O primeiro comando testa as operações de enfileirar, desenfileirar, frente e tamanho. O segundo compara uma fila baseada em `Array.shift()` com uma fila encadeada. Os tempos variam de acordo com o computador.

## Parte 2 — Redis

Com o Redis ligado, execute:

```bash
npm run redis:basico
npm run redis:list
npm run redis:prioridade
npm run redis:streams:produtor
```

Para testar Streams, abra outro terminal e execute:

```bash
npm run redis:streams:worker
```

Os exemplos limpam apenas as chaves de demonstração que usam.

## Parte 3 — Projeto de fila de e-mails

A aplicação simula o envio de e-mails (não envia mensagens reais). A API adiciona tarefas à fila; dois workers podem processá-las. Há até três tentativas e uma lista de falhas.

Em três terminais:

```bash
npm run email:api
npm run email:worker -- worker-1
npm run email:worker -- worker-2
```

Envie uma tarefa em outro terminal:

```bash
curl -X POST http://localhost:3000/emails \
  -H "Content-Type: application/json" \
  -d '{"para":"aluno@ifpb.edu.br","assunto":"Teste da fila"}'
```

Teste uma tarefa que falha:

```bash
curl -X POST http://localhost:3000/emails \
  -H "Content-Type: application/json" \
  -d '{"para":"teste@invalido.com","assunto":"Teste de falha"}'
```

Consulte o status:

```bash
curl http://localhost:3000/status
```

Para conferir a lista de falhas, execute:

```bash
docker compose exec redis redis-cli LRANGE fila:emails:falhas 0 -1
```

### Teste de recuperação

1. Deixe apenas `worker-1` ligado.
2. Envie uma tarefa.
3. Encerre o worker durante o processamento (Ctrl+C pode encerrar de forma graciosa; para simular queda abrupta, feche/encerre o processo).
4. Inicie novamente com o mesmo identificador:

```bash
npm run email:worker -- worker-1
```

O worker tenta recuperar as tarefas que ficaram na lista de processamento.

## Parte 4 — Projeto de extração de texto de PDFs

A aplicação recebe arquivos PDF, registra um job no Redis e deixa a extração para os workers. O painel web acompanha o status e permite abrir o texto extraído.

Em três terminais:

```bash
npm run pdf:api
npm run pdf:worker -- pdf-worker-1
npm run pdf:monitor
```

Abra a porta **3001** no Codespaces e acesse a aplicação. Envie um PDF de texto (PDF escaneado/imagem pode não ter texto selecionável).

Limites: até 10 arquivos por envio e 20 MB por arquivo. Os arquivos ficam nas pastas `projeto-pdfs/uploads` e `projeto-pdfs/resultados`. A extração é local e não usa OCR.

## Parte 5 — BullMQ

O exemplo mostra a versão com biblioteca pronta, com tentativas, atraso e prioridade.

```bash
npm run bullmq:produtor
npm run bullmq:worker
```

Execute o worker em um terminal separado do produtor. A tarefa com endereço `@invalido.com` falha de propósito para demonstrar novas tentativas.

## Comandos úteis

```bash
docker compose logs -f redis
docker compose exec redis redis-cli PING
docker compose down
```

Para apagar também os dados persistidos do Redis:

```bash
docker compose down -v
```

## Conceitos demonstrados

- FIFO: primeiro que entra, primeiro que sai.
- Redis List: fila simples com `LPUSH` e `RPOP`.
- `BLMOVE`: move a tarefa para uma lista de processamento antes de executar.
- Sorted Set: prioridade e agendamento.
- Streams: grupos de consumidores, pendências e confirmação com `XACK`.
- Produtor/consumidor: API e workers em processos separados.
- Recuperação, retentativas e fila de falhas (DLQ).
- BullMQ: biblioteca que oferece recursos de fila prontos.

## Observações

- O envio de e-mails é simulado para fins didáticos.
- A extração de PDF é feita sem OCR.
- Os workers de PDF e a API compartilham o mesmo sistema de arquivos. Para máquinas diferentes, seria necessário armazenamento compartilhado.
- Este é um projeto educacional, não uma configuração pronta para produção.
