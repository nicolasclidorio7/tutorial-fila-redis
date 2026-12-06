import { createClient } from 'redis';
const client = createClient({ url: process.env.REDIS_URL ?? 'redis://localhost:6379' });
client.on('error', console.error);
await client.connect();

try {
  await client.set('aula:aluno:nome', 'Maria');
  console.log('String:', await client.get('aula:aluno:nome'));

  await client.hSet('aula:aluno:1', { nome: 'Maria', curso: 'TSI', periodo: '3' });
  console.log('Hash:', await client.hGetAll('aula:aluno:1'));

  await client.sAdd('aula:disciplinas', ['redes', 'web', 'redes']);
  console.log('Set:', await client.sMembers('aula:disciplinas'));

  await client.zAdd('aula:ranking', [
    { score: 87, value: 'Ana' }, { score: 95, value: 'Bruno' }
  ]);
  console.log('Sorted Set:', await client.zRange('aula:ranking', 0, -1, { REV: true, WITHSCORES: true }));
} finally {
  await client.del(['aula:aluno:nome', 'aula:aluno:1', 'aula:disciplinas', 'aula:ranking']);
  await client.close();
}
