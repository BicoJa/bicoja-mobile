import {
  Job,
  JobCategory,
  Endereco,
  StatusVaga,
} from '../types';

import {
  buscarVagasPorProfissional,
  buscarVagasPorContratante,
} from './api';

type UserRole = 'trabalhador' | 'contratante';

type VagaResponseDTO = {
  id: number;
  titulo: string;
  descricao: string;
  habilidade: string;
  endereco?: {
    cep?: string;
    logradouro?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    uf?: string;
  };
  status: string;
  tempoPublicacao: string;
  nomeContratante: string;
  telefoneContratante: string;
  tempoEncerramento?: string;
  tempoCancelamento?: string;
};

function converterCategoria(habilidade: string): JobCategory {
  const categorias: Record<string, JobCategory> = {
    pedreiro: 'Pedreiro',
    encanador: 'Encanador',
    eletricista: 'Eletricista',
    gesseiro: 'Gesseiro',
    ajudante: 'Ajudante',
    pintor: 'Pintor',
  };

  const categoria = categorias[habilidade.trim().toLowerCase()];

  if (!categoria) {
    throw new Error(
      `Categoria de vaga não reconhecida: ${habilidade}`,
    );
  }

  return categoria;
}

function converterStatus(status: string): StatusVaga {
  const statusValidos: StatusVaga[] = [
    'ABERTA',
    'ENCERRADA',
    'CANCELADA',
  ];

  if (!statusValidos.includes(status as StatusVaga)) {
    throw new Error(`Status de vaga não reconhecido: ${status}`);
  }

  return status as StatusVaga;
}

function converterVaga(vaga: VagaResponseDTO): Job {
  const endereco: Endereco = {
    cep: vaga.endereco?.cep || '',
    logradouro: vaga.endereco?.logradouro || '',
    numero: vaga.endereco?.numero || '',
    complemento: vaga.endereco?.complemento || undefined,
    bairro: vaga.endereco?.bairro || '',
    cidade: vaga.endereco?.cidade || '',
    uf: vaga.endereco?.uf || '',
  };

  return {
    id: String(vaga.id),
    title: vaga.titulo,
    category: converterCategoria(vaga.habilidade),
    contractor: vaga.nomeContratante,
    endereco,
    distance: 'Não informado',
    schedule: 'Não informado',
    description: vaga.descricao,
    benefits: [],
    postedAt: vaga.tempoPublicacao || 'Data não informada',
    imageUrl: '',
    status: converterStatus(vaga.status),
  };
}

export async function getJobs(
  userId: number | null,
  role: UserRole,
): Promise<Job[]> {
  if (userId === null) {
    throw new Error('ID do usuário não informado.');
  }

  const vagas =
    role === 'trabalhador'
      ? await buscarVagasPorProfissional()
      : await buscarVagasPorContratante('ABERTA');

  return vagas.map((vaga) =>
    converterVaga(vaga as VagaResponseDTO),
  );
}