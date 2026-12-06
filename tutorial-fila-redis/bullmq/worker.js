import { Worker } from 'bullmq';

const connection = { host: '127.0.0.1', port: 6379 };
const worker = new Worker('emails-bullmq', async job => {
  await new Promise(resolve => setTimeout(resolve, 500));
  if (job.data.para.endsWith('@invalido.com')) throw new Error('domínio inválido (simulado)');
  console.log(`E-mail simulado: ${job.data.assunto} -> ${job.data.para}`);
  return { enviadoEm: new Date().toISOString() };
}, { connection, concurrency: 3 });

worker.on('completed', job => console.log(`Concluída tarefa ${job.id}`));
worker.on('failed', (job, erro) => console.log(`Falha ${job?.id}: ${erro.message}`));
console.log('Worker BullMQ aguardando tarefas. Ctrl+C para sair.');

process.on('SIGINT', async () => {
  await worker.close();
  process.exit(0);
});
