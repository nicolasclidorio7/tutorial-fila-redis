import { createClient } from 'redis';
const client = createClient({ url: process.env.REDIS_URL ?? 'redis://localhost:6379' });
client.on('error', console.error);
await client.connect();

try {
  const stream = 'aula:fila:pedidos';
  await client.del(stream);
  for (const [pedido, cliente] of [[101, 'Ana'], [102, 'Bruno'], [103, 'Caio']]) {
    const id = await client.xAdd(stream, '*', { pedido: String(pedido), cliente });
    console.log('Pedido publicado:', id);
  }
  try {
    await client.xGroupCreate(stream, 'cozinha', '0', { MKSTREAM: true });
    console.log('Grupo cozinha criado.');
  } catch (erro) {
    if (!erro.message.includes('BUSYGROUP')) throw erro;
  }
} finally {
  await client.close();
}
