import { createClient } from 'redis';
const client = createClient({ url: process.env.REDIS_URL ?? 'redis://localhost:6379' });
client.on('error', console.error);
await client.connect();

try {
  const prioridade = 'aula:fila:prioridade';
  const agendada = 'aula:fila:agendada';
  const pronta = 'aula:fila:pronta';
  await client.del([prioridade, agendada, pronta]);

  await client.zAdd(prioridade, [
    { score: 3, value: 'baixa' },
    { score: 1, value: 'urgente' },
    { score: 2, value: 'normal' }
  ]);
  console.log('Sai primeiro:', await client.zPopMin(prioridade));

  await client.zAdd(agendada, {
    score: Date.now() + 1500,
    value: JSON.stringify({ id: 1, tarefa: 'Lembrete' })
  });
  console.log('Agendada para daqui a 1,5 segundo.');

  await new Promise(resolve => setTimeout(resolve, 1600));
  const vencidas = await client.zRange(agendada, '-inf', Date.now(), { BY: 'SCORE' });
  for (const tarefa of vencidas) {
    if (await client.zRem(agendada, tarefa)) await client.lPush(pronta, tarefa);
  }
  console.log('Tarefas prontas:', await client.lRange(pronta, 0, -1));
} finally {
  await client.del(['aula:fila:prioridade', 'aula:fila:agendada', 'aula:fila:pronta']);
  await client.close();
}
