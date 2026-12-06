import { performance } from 'node:perf_hooks';
import { FilaArray } from './fila-array.js';
import { FilaEncadeada } from './fila-encadeada.js';

const tamanhos = [5000, 10000, 20000, 40000];
const repeticoes = 3;

function medir(Classe, n) {
  const fila = new Classe();
  const inicio = performance.now();
  for (let i = 0; i < n; i++) fila.enfileirar(i);
  const meio = performance.now();
  while (!fila.estaVazia()) fila.desenfileirar();
  const fim = performance.now();
  return { entrada: meio - inicio, saida: fim - meio };
}

console.log('Os tempos variam conforme o computador. Valores em ms.\n');
console.log('Itens | Fila | Enfileirar | Desenfileirar');
for (const n of tamanhos) {
  for (const Classe of [FilaArray, FilaEncadeada]) {
    const resultados = Array.from({ length: repeticoes }, () => medir(Classe, n));
    const mediana = (chave) => resultados.map(r => r[chave]).sort((a,b)=>a-b)[1];
    console.log(`${n} | ${Classe.name} | ${mediana('entrada').toFixed(2)} | ${mediana('saida').toFixed(2)}`);
  }
}
