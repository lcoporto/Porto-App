/**
 * Definindo as entidades do SICAP em Português
 */

export interface Usuario {
  id: string;
  nome: string;
  funcao: 'mecanico' | 'gestor';
  workshopId: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  vin: string;
  marca: string;
  modelo: string;
  ano: number;
  tipoMotor: string;
}

export interface Peca {
  id: string;
  categoria: string;
  codigoOEM?: string;
  especificacoesTecnicas: Record<string, any>;
  descricao: string;
}

export interface MetadadosImagem {
  id: string;
  s3Url: string;
  resultadosInferencia: Record<string, any>;
  scoreConfianca: number;
}

export interface Estoque {
  id: string;
  workshopId: string;
  pecaId: string;
  quantidade: number;
  localizacao: string;
}

export interface Fornecedor {
  id: string;
  nome: string;
  ratingConfiabilidade: number;
}

export interface Cotacao {
  id: string;
  pecaId: string;
  fornecedorId: string;
  nomeFornecedor: string;
  preco: number;
  prazoEntrega: number; // em dias
  custoEnvio: number;
  urlCompra: string;
}

export enum StatusPedido {
  PENDENTE = 'pendente',
  APROVADO = 'aprovado',
  ENTREGUE = 'entregue'
}

export interface Pedido {
  id: string;
  usuarioId: string;
  cotacaoId: string;
  status: StatusPedido;
  valorTotal: number;
  dataCriacao: Date;
}
