// ============================================
// CONFIGURAÇÃO DA API
// ============================================

const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim();

export function isApiConfigured(): boolean {
  return Boolean(API_URL);
}


// ============================================
// AUTENTICAÇÃO JWT
// ============================================

let authToken: string | null = null;

export function setAuthToken(token: string): void {
  authToken = token;
}

export function clearAuthToken(): void {
  authToken = null;
}


// ============================================
// TIPOS E STATUS
// ============================================

export type UsuarioCadastroDTO = {
  nome: string;
  telefone: string;
  cpf: string;
  senha: string;
};

export type UsuarioResponseDTO = {
  id_usuario: number;
  nome: string;
  telefone: string;
  cpf: string;
};

export type AlterarSenhaDTO = {
  senhaAtual: string;
  novaSenha: string;
};

export type HabilidadeResponseDTO = {
  id: number;
  nome: string;
};

export type NotificacaoResponseDTO = {
  id: number;
  idUsuario: number;
  mensagem: string;
  dataCriacao: string;
  lida: boolean;
};

export type StatusVaga =
  | 'ABERTA'
  | 'ENCERRADA'
  | 'CANCELADA';

export type StatusCandidatura =
  | 'PENDENTE'
  | 'ACEITA'
  | 'RECUSADA'
  | 'CANCELADA';

export type StatusContratacao =
  | 'AGUARDANDO_ACEITE'
  | 'ACEITA'
  | 'RECUSADA'
  | 'CONCLUIDA';

export type VagaRequestDTO = {
  habilidade: string;
  titulo: string;
  descricao: string;
  endereco: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    uf: string;
  };
};

export type AtualizarStatusVagaDTO = Record<string, unknown>;

export type CandidaturaResponseDTO = {
  id: number;
  idVaga: number;
  idProfissional: number;
  nomeProfissional: string;
  avaliacao: number | null;
  status: StatusCandidatura;
};

export type ContratacaoResponseDTO = {
  id: number;
  idVaga: number;
  tituloVaga: string;
  nomeContratante: string;
  telefoneContratante: string;
  idProfissional: number;
  nomeProfissional: string;
  status: StatusContratacao;
  dataContratacao: string;
  avaliada: boolean;
};

export type AvaliacaoProfissionalRequestDTO = {
  nota: number;
  comentario?: string;
};

export type AvaliacaoProfissionalResponseDTO = {
  id: number;
  idContratacao: number;
  idAvaliador: number;
  nomeAvaliador: string;
  idProfissional: number;
  nomeProfissional: string;
  nota: number;
  comentario: string | null;
};

// DTO com a avaliação média do perfil profissional
export type ProfissionalAvaliacaoDTO = {
  avaliacao: number | null;
};


// ============================================
// FUNÇÃO CENTRAL DE REQUISIÇÕES
// ============================================

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  incluirToken: boolean = true
): Promise<T> {

  if (!API_URL) {
    throw new Error(
      'Configure EXPO_PUBLIC_API_URL no arquivo .env'
    );
  }

  const headers = new Headers(init?.headers);

  headers.set('Accept', 'application/json');

  if (init?.body) {
    headers.set('Content-Type', 'application/json');
  }

  // Adiciona JWT somente quando solicitado.
  if (authToken && incluirToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  console.log('🔐 AUTENTICAÇÃO:', {
    endpoint: path,
    tokenDisponivel: Boolean(authToken),
    tokenEnviado: Boolean(authToken && incluirToken),
  });

  const baseUrl = API_URL.replace(/\/+$/, '');

  const response = await fetch(
    `${baseUrl}${path}`,
    {
      ...init,
      headers,
    }
  );

  console.log(
    '📥 REQUISIÇÃO:',
    path,
    '| STATUS:',
    response.status
  );

  if (!response.ok) {
    const mensagem = await response.text();

    if (response.status === 401) {
      throw new Error(
        'Sessão não autenticada ou token inválido. Faça login novamente.'
      );
    }

    if (response.status === 403) {
      throw new Error(
        'Você não tem permissão para realizar esta operação.'
      );
    }

    throw new Error(
      mensagem || `Erro na API: HTTP ${response.status}`
    );
  }

  if (
    response.status === 204 ||
    response.status === 205
  ) {
    return undefined as T;
  }

  const texto = await response.text();

  if (!texto) {
    return undefined as T;
  }

  return JSON.parse(texto) as T;
}


// ============================================
// USUÁRIO
// ============================================

// Cadastrar usuário.
// Cadastro é público, portanto não envia JWT.

export function cadastrarUsuario(
  dados: UsuarioCadastroDTO
): Promise<UsuarioResponseDTO> {

  return requestJson<UsuarioResponseDTO>(
    '/usuario/cadastro',
    {
      method: 'POST',
      body: JSON.stringify(dados),
    },
    false
  );
}


// Alterar telefone do usuário autenticado

export async function alterarTelefone(
  novoTelefone: string
): Promise<void> {

  return requestJson<void>(
    '/usuario/telefone',
    {
      method: 'PATCH',
      body: JSON.stringify({
        novoTelefone,
      }),
    }
  );
}


// Alterar senha do usuário autenticado

export async function alterarSenha(
  dados: AlterarSenhaDTO
): Promise<void> {

  return requestJson<void>(
    '/usuario/senha',
    {
      method: 'PATCH',
      body: JSON.stringify(dados),
    }
  );
}


// ============================================
// VAGAS
// ============================================

// Buscar vagas disponíveis para o profissional autenticado.

export function getJobsFromApi(): Promise<unknown> {
  return requestJson<unknown>(
    '/vaga/profissional'
  );
}


// Criar vaga

export function criarVaga(
  dados: VagaRequestDTO
): Promise<void> {

  return requestJson<void>(
    '/vaga',
    {
      method: 'POST',
      body: JSON.stringify(dados),
    }
  );
}


// Buscar vagas por profissional autenticado

export function buscarVagasPorProfissional(): Promise<any[]> {

  return requestJson<any[]>(
    '/vaga/profissional'
  );
}


// Buscar vagas do contratante autenticado

export function buscarVagasPorContratante(
  status: StatusVaga
): Promise<any[]> {

  const params = new URLSearchParams({
    status,
  });

  return requestJson<any[]>(
    `/vaga/contratante?${params.toString()}`
  );
}


// Atualizar status da vaga

export function atualizarStatusVaga(
  id: number,
  dados: AtualizarStatusVagaDTO
): Promise<void> {

  return requestJson<void>(
    `/vaga/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify(dados),
    }
  );
}


// ============================================
// CANDIDATURAS
// ============================================

// Criar candidatura

export function criarCandidatura(
  idVaga: number
): Promise<CandidaturaResponseDTO> {

  const params = new URLSearchParams({
    idVaga: String(idVaga),
  });

  return requestJson<CandidaturaResponseDTO>(
    `/candidatura?${params.toString()}`,
    {
      method: 'POST',
    }
  );
}


// Listar candidaturas do profissional autenticado

export function listarCandidaturasPorProfissional():
  Promise<CandidaturaResponseDTO[]> {

  return requestJson<CandidaturaResponseDTO[]>(
    '/candidatura/profissional'
  );
}


// Listar candidaturas recebidas em uma vaga

export function listarCandidaturasPorVaga(
  idVaga: number
): Promise<CandidaturaResponseDTO[]> {

  return requestJson<CandidaturaResponseDTO[]>(
    `/candidatura/vaga/${idVaga}`
  );
}


// Atualizar status da candidatura

export function atualizarStatusCandidatura(
  id: number,
  status: StatusCandidatura
): Promise<CandidaturaResponseDTO> {

  return requestJson<CandidaturaResponseDTO>(
    `/candidatura/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        status,
      }),
    }
  );
}


// Listar candidaturas do profissional por status

export function listarCandidaturasPorProfissionalEStatus(
  status: StatusCandidatura
): Promise<CandidaturaResponseDTO[]> {

  const params = new URLSearchParams({
    status,
  });

  return requestJson<CandidaturaResponseDTO[]>(
    `/candidatura/profissional/status?${params.toString()}`
  );
}


// Listar candidaturas de uma vaga por status

export function listarCandidaturasPorVagaEStatus(
  idVaga: number,
  status: StatusCandidatura
): Promise<CandidaturaResponseDTO[]> {

  const params = new URLSearchParams({
    status,
  });

  return requestJson<CandidaturaResponseDTO[]>(
    `/candidatura/vaga/${idVaga}/status?${params.toString()}`
  );
}


// Cancelar candidatura

export function cancelarCandidatura(
  id: number
): Promise<CandidaturaResponseDTO> {

  return requestJson<CandidaturaResponseDTO>(
    `/candidatura/${id}/cancelar`,
    {
      method: 'PATCH',
    }
  );
}


// ============================================
// CONTRATAÇÕES
// ============================================

// Listar contratações do profissional autenticado

export function listarContratacoesPorProfissional():
  Promise<ContratacaoResponseDTO[]> {

  return requestJson<ContratacaoResponseDTO[]>(
    '/contratacao/profissional'
  );
}


// Consultar contratação específica

export function buscarContratacaoPorId(
  id: number
): Promise<ContratacaoResponseDTO> {

  return requestJson<ContratacaoResponseDTO>(
    `/contratacao/${id}`
  );
}


// Aceitar ou recusar contratação

export function atualizarStatusContratacao(
  id: number,
  status: StatusContratacao
): Promise<ContratacaoResponseDTO> {

  const params = new URLSearchParams({
    status,
  });

  return requestJson<ContratacaoResponseDTO>(
    `/contratacao/${id}/status?${params.toString()}`,
    {
      method: 'PATCH',
    }
  );
}


// Listar contratações por status

export function listarContratacoesPorStatus(
  status: StatusContratacao
): Promise<ContratacaoResponseDTO[]> {

  const params = new URLSearchParams({
    status,
  });

  return requestJson<ContratacaoResponseDTO[]>(
    `/contratacao/profissional/status?${params.toString()}`
  );
}


// Concluir contratação pelo contratante

export function concluirContratacao(
  id: number
): Promise<ContratacaoResponseDTO> {

  return requestJson<ContratacaoResponseDTO>(
    `/contratacao/${id}/concluir`,
    {
      method: 'PATCH',
    }
  );
}


// ============================================
// AVALIAÇÃO PROFISSIONAL
// ============================================

// Avaliar profissional

export function avaliarProfissional(
  idContratacao: number,
  dados: AvaliacaoProfissionalRequestDTO
): Promise<AvaliacaoProfissionalResponseDTO> {

  return requestJson<AvaliacaoProfissionalResponseDTO>(
    `/avaliacao-profissional/${idContratacao}`,
    {
      method: 'POST',
      body: JSON.stringify(dados),
    }
  );
}


// Buscar avaliação média do profissional autenticado

export function buscarAvaliacaoProfissional():
  Promise<ProfissionalAvaliacaoDTO> {

  return requestJson<ProfissionalAvaliacaoDTO>(
    '/profissional/perfil'
  );
}


// ============================================
// NOTIFICAÇÕES
// ============================================

// Listar todas as notificações do usuário autenticado

export function listarNotificacoes():
  Promise<NotificacaoResponseDTO[]> {

  return requestJson<NotificacaoResponseDTO[]>(
    '/notificacao'
  );
}


// Listar notificações não lidas

export function listarNotificacoesNaoLidas():
  Promise<NotificacaoResponseDTO[]> {

  return requestJson<NotificacaoResponseDTO[]>(
    '/notificacao/nao-lidas'
  );
}


// Contar notificações não lidas

export function contarNotificacoesNaoLidas():
  Promise<number> {

  return requestJson<number>(
    '/notificacao/contar-nao-lidas'
  );
}


// Marcar notificação como lida

export function marcarNotificacaoComoLida(
  idNotificacao: number
): Promise<NotificacaoResponseDTO> {

  return requestJson<NotificacaoResponseDTO>(
    `/notificacao/${idNotificacao}/lida`,
    {
      method: 'PATCH',
    }
  );
}


// ============================================
// HABILIDADES E PERFIL PROFISSIONAL
// ============================================

// Listar habilidades disponíveis

export async function listarHabilidades():
  Promise<HabilidadeResponseDTO[]> {

  return requestJson<HabilidadeResponseDTO[]>(
    '/habilidade'
  );
}


// Atualizar habilidades do profissional autenticado

export async function atualizarHabilidadesProfissional(
  habilidadesIds: number[]
): Promise<void> {

  return requestJson<void>(
    '/profissional/perfil/habilidades',
    {
      method: 'PUT',
      body: JSON.stringify({
        habilidadesIds,
      }),
    }
  );
}


// DTO para criação do perfil profissional

export type CriarProfissionalDTO = {
  habilidadesIds: number[];
};


// Criar perfil profissional

export function criarPerfilProfissional(
  dados: CriarProfissionalDTO
): Promise<void> {

  return requestJson<void>(
    '/profissional/perfil',
    {
      method: 'POST',
      body: JSON.stringify(dados),
    }
  );
}


// Verificar se o usuário autenticado possui perfil profissional

export async function verificarPerfilProfissional():
  Promise<boolean> {

  return requestJson<boolean>(
    '/profissional/perfil/existe'
  );
}


// ============================================
// CONTRATAÇÕES POR VAGA
// ============================================

export function listarContratacoesPorVaga(
  idVaga: number
): Promise<ContratacaoResponseDTO[]> {

  return requestJson<ContratacaoResponseDTO[]>(
    `/contratacao/vaga/${idVaga}`
  );
}