import { Queue } from 'bullmq';

const connection = { host: '127.0.0.1', port: 6379 };
const fila = new Queue('emails-bullmq', { connection });

try {
  await fila.add('confirmacao', {
    para: 'aluno@ifpb.edu.br', assunto: 'Inscrição confirmada'
  }, { removeOnComplete: 100 });

  await fila.add('teste-falha', {
    para: 'x@invalido.com', assunto: 'Teste de falha'
  }, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: 100
  });

  await fila.add('lembrete', {
    para: 'bruno@ifpb.edu.br', assunto: 'Lembrete da prova'
  }, { delay: 3000, removeOnComplete: 100 });

  console.log('Tarefas adicionadas:', await fila.getJobCounts('wait', 'delayed', 'failed'));
} finally {
  await fila.close();
}
