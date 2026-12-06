import { FilaArray } from './fila-array.js';
import { FilaEncadeada } from './fila-encadeada.js';

for (const Classe of [FilaArray, FilaEncadeada]) {
  const fila = new Classe();
  fila.enfileirar('Ana');
  fila.enfileirar('Bruno');
  fila.enfileirar('Caio');

  console.log(`\n${Classe.name}`);
  console.log('Frente:', fila.frente());
  console.log('Saiu:', fila.desenfileirar());
  console.log('Saiu:', fila.desenfileirar());
  console.log('Tamanho:', fila.tamanho());
  console.log('Vazia?', fila.estaVazia());
}
