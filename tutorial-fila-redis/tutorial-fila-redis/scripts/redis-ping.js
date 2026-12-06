import { createClient } from 'redis';

const client = createClient({ url: process.env.REDIS_URL ?? 'redis://localhost:6379' });
client.on('error', (erro) => console.error('Redis:', erro.message));

try {
  await client.connect();
  console.log('Resposta do Redis:', await client.ping());
} catch (erro) {
  console.error('Não foi possível conectar ao Redis. Ele está ligado?');
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  if (client.isOpen) await client.close();
}
