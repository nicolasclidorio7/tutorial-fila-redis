import { createClient } from 'redis';
const client = createClient({ url: process.env.REDIS_URL ?? 'redis://localhost:6379' });
client.on('error', console.error);
await client.connect();
const stream = 'aula:fila:pedidos';
const grupo = 'cozinha';
const consumidor = process.argv[2] ?? `worker-${process.pid}`;

try {
  try {
    await client.xGroupCreate(stream, grupo, '0', { MKSTREAM: true });
  } catch (erro) {
    if (!erro.message.includes('BUSYGROUP')) throw erro;
  }

  console.log(`${consumidor} aguardando pedidos. Ctrl+C para sair.`);
  let ativo = true;
  process.on('SIGINT', () => { ativo = false; });

  while (ativo) {
    const resposta = await client.xReadGroup(
      grupo, consumidor, { key: stream, id: '>' }, { COUNT: 5, BLOCK: 2000 }
    );
    if (!resposta) continue;
    for (const entrada of resposta[0].messages) {
      console.log(`${consumidor} processando`, entrada.message);
      await new Promise(resolve => setTimeout(resolve, 300));
      await client.xAck(stream, grupo, entrada.id);
      console.log('Confirmado:', entrada.id);
    }
  }
} finally {
  await client.close();
}
