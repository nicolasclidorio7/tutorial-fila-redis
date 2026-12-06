class No {
  constructor(valor) {
    this.valor = valor;
    this.proximo = null;
  }
}

export class FilaEncadeada {
  inicio = null;
  fim = null;
  quantidade = 0;

  enfileirar(item) {
    const novo = new No(item);
    if (this.fim) this.fim.proximo = novo;
    else this.inicio = novo;
    this.fim = novo;
    this.quantidade++;
  }

  desenfileirar() {
    if (this.estaVazia()) return undefined;
    const valor = this.inicio.valor;
    this.inicio = this.inicio.proximo;
    if (!this.inicio) this.fim = null;
    this.quantidade--;
    return valor;
  }

  frente() { return this.inicio?.valor; }
  tamanho() { return this.quantidade; }
  estaVazia() { return this.quantidade === 0; }
}
