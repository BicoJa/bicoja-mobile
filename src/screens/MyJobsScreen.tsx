import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomNavigation } from '../components/BottomNavigation';

import type { Job, JobCategory } from '../types';

import {
  buscarVagasPorContratante,
  type StatusVaga,
} from '../services/api';

// =====================================================
// TIPOS
// =====================================================

type MyJobsScreenProps = {
  onSelectJob: (job: Job) => void;
  onOpenChat: (job: Job) => void;
  onOpenJobs: () => void;
  onOpenProfile: () => void;
};

type FiltroVaga = 'TODAS' | StatusVaga;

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

  status?: StatusVaga;
  tempoPublicacao?: string;
  nomeContratante?: string;
  telefoneContratante?: string;
  tempoEncerramento?: string;
  tempoCancelamento?: string;
};

type VagaListada = {
  job: Job;
  status: StatusVaga;
};

// =====================================================
// ABAS
// =====================================================

const TABS: { id: FiltroVaga; label: string }[] = [
  { id: 'TODAS', label: 'Todas' },
  { id: 'ABERTA', label: 'Abertas' },
  { id: 'ENCERRADA', label: 'Encerradas' },
  { id: 'CANCELADA', label: 'Canceladas' },
];

// =====================================================
// CONVERSÃO DE CATEGORIA
// =====================================================

function converterCategoria(habilidade: string): JobCategory {
  const categorias: Record<string, JobCategory> = {
    pedreiro: 'Pedreiro',
    encanador: 'Encanador',
    eletricista: 'Eletricista',
    gesseiro: 'Gesseiro',
    ajudante: 'Ajudante',
    pintor: 'Pintor',
  };

  const chave = habilidade.trim().toLowerCase();

  const categoria = categorias[chave];

  if (!categoria) {
    throw new Error(
      `A habilidade "${habilidade}" não possui uma categoria correspondente no aplicativo.`,
    );
  }

  return categoria;
}

// =====================================================
// CONVERSÃO DA VAGA
// =====================================================

function converterVaga(
  vaga: VagaResponseDTO,
  statusConsultado: StatusVaga,
): Job {
  return {
    id: String(vaga.id),

    title: vaga.titulo,

    category: converterCategoria(vaga.habilidade),

    contractor: vaga.nomeContratante || 'Contratante',

    endereco: {
      cep: vaga.endereco?.cep || '',
      logradouro: vaga.endereco?.logradouro || '',
      numero: vaga.endereco?.numero || '',
      complemento: vaga.endereco?.complemento || undefined,
      bairro: vaga.endereco?.bairro || '',
      cidade: vaga.endereco?.cidade || '',
      uf: vaga.endereco?.uf || '',
    },

    distance: 'Não informado',

    schedule: 'Não informado',

    description: vaga.descricao,

    benefits: [],

    postedAt: vaga.tempoPublicacao || 'Data não informada',

    imageUrl: '',

    status: vaga.status || statusConsultado,
  };
}

// =====================================================
// TELA MINHAS VAGAS
// =====================================================

export function MyJobsScreen({
  onSelectJob,
  onOpenJobs,
  onOpenProfile,
}: MyJobsScreenProps) {
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<FiltroVaga>('TODAS');

  const [vagas, setVagas] = useState<VagaListada[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  // =====================================================
  // BUSCAR VAGAS DO CONTRATANTE
  // =====================================================

  const carregarVagas = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [abertas, encerradas, canceladas] = await Promise.all([
        buscarVagasPorContratante('ABERTA'),
        buscarVagasPorContratante('ENCERRADA'),
        buscarVagasPorContratante('CANCELADA'),
      ]);

      const todasVagas: VagaListada[] = [
        ...abertas.map((vaga) => ({
          job: converterVaga(
            vaga as VagaResponseDTO,
            'ABERTA',
          ),
          status: 'ABERTA' as StatusVaga,
        })),

        ...encerradas.map((vaga) => ({
          job: converterVaga(
            vaga as VagaResponseDTO,
            'ENCERRADA',
          ),
          status: 'ENCERRADA' as StatusVaga,
        })),

        ...canceladas.map((vaga) => ({
          job: converterVaga(
            vaga as VagaResponseDTO,
            'CANCELADA',
          ),
          status: 'CANCELADA' as StatusVaga,
        })),
      ];

      setVagas(todasVagas);
    } catch (err) {
      console.error('Erro ao carregar minhas vagas:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar suas vagas.',
      );

      setVagas([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // =====================================================
  // CARREGAMENTO INICIAL
  // =====================================================

  useEffect(() => {
    carregarVagas();
  }, [carregarVagas]);

  // =====================================================
  // FILTRAR VAGAS
  // =====================================================

  const vagasFiltradas = useMemo(() => {
    if (activeTab === 'TODAS') {
      return vagas;
    }

    return vagas.filter(
      (vaga) => vaga.status === activeTab,
    );
  }, [vagas, activeTab]);

  // =====================================================
  // CONTADORES
  // =====================================================

  const quantidadePorStatus = (status: FiltroVaga) => {
    if (status === 'TODAS') {
      return vagas.length;
    }

    return vagas.filter(
      (vaga) => vaga.status === status,
    ).length;
  };

  // =====================================================
  // ABRIR DETALHES
  // =====================================================

  const handleSelectJob = (job: Job) => {
    onSelectJob(job);
  };

  // =====================================================
  // RENDERIZAÇÃO
  // =====================================================

  return (
    <View
      style={[
        styles.screen,
        { marginTop: -insets.top },
      ]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: 110 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* CABEÇALHO */}

        <View
          style={[
            styles.header,
            { paddingTop: 24 + insets.top },
          ]}
        >
          <Text style={styles.eyebrow}>
            BICO JÁ
          </Text>

          <Text style={styles.title}>
            Minhas Vagas
          </Text>

          <Text style={styles.subtitle}>
            Gerencie as vagas que você publicou.
          </Text>
        </View>

        <View style={styles.main}>
          {/* BOTÃO ATUALIZAR */}

          <Pressable
            style={[
              styles.refreshButton,
              loading && styles.disabledButton,
            ]}
            onPress={carregarVagas}
            disabled={loading}
          >
            <Text style={styles.refreshButtonText}>
              {loading ? 'Atualizando...' : 'Atualizar vagas'}
            </Text>
          </Pressable>

          {/* ABAS */}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabs}
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;

              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={[
                    styles.tab,
                    selected && styles.selectedTab,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      selected && styles.selectedTabText,
                    ]}
                  >
                    {tab.label} ({quantidadePorStatus(tab.id)})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* CARREGAMENTO */}

          {loading && (
            <View style={styles.messageContainer}>
              <ActivityIndicator
                size="large"
                color="#FF6410"
              />

              <Text style={styles.messageText}>
                Carregando suas vagas...
              </Text>
            </View>
          )}

          {/* ERRO */}

          {!loading && error && (
            <View style={styles.messageContainer}>
              <Text style={styles.errorTitle}>
                Não foi possível carregar suas vagas.
              </Text>

              <Text style={styles.messageText}>
                {error}
              </Text>

              <Pressable
                style={styles.retryButton}
                onPress={carregarVagas}
              >
                <Text style={styles.retryButtonText}>
                  Tentar novamente
                </Text>
              </Pressable>
            </View>
          )}

          {/* LISTA VAZIA */}

          {!loading &&
            !error &&
            vagasFiltradas.length === 0 && (
              <View style={styles.messageContainer}>
                <Text style={styles.emptyTitle}>
                  Nenhuma vaga encontrada.
                </Text>

                <Text style={styles.messageText}>
                  {activeTab === 'TODAS'
                    ? 'Você ainda não publicou nenhuma vaga.'
                    : 'Não existem vagas com este status.'}
                </Text>
              </View>
            )}

          {/* LISTAGEM */}

          {!loading &&
            !error &&
            vagasFiltradas.map(({ job, status }) => (
              <View
                key={job.id}
                style={styles.card}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryText}>
                      {job.category}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      status === 'ABERTA' && styles.statusOpen,
                      status === 'ENCERRADA' && styles.statusClosed,
                      status === 'CANCELADA' && styles.statusCancelled,
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {getStatusLabel(status)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.jobTitle}>
                  {job.title}
                </Text>

                <Text style={styles.address}>
                  {formatarEndereco(job)}
                </Text>

                <Text
                  style={styles.description}
                  numberOfLines={3}
                >
                  {job.description}
                </Text>

                <Text style={styles.postedAt}>
                  Publicação: {job.postedAt}
                </Text>

                <Pressable
                  style={styles.detailsButton}
                  onPress={() => handleSelectJob(job)}
                >
                  <Text style={styles.detailsButtonText}>
                    Ver detalhes
                  </Text>
                </Pressable>
              </View>
            ))}
        </View>
      </ScrollView>

      {/* NAVEGAÇÃO INFERIOR */}

      <BottomNavigation
        active="myJobs"
        onJobsPress={onOpenJobs}
        onMyJobsPress={() => undefined}
        onProfilePress={onOpenProfile}
      />
    </View>
  );
}

// =====================================================
// FUNÇÕES AUXILIARES
// =====================================================

function getStatusLabel(status: StatusVaga): string {
  switch (status) {
    case 'ABERTA':
      return 'Aberta';

    case 'ENCERRADA':
      return 'Encerrada';

    case 'CANCELADA':
      return 'Cancelada';

    default:
      return 'Desconhecido';
  }
}

function formatarEndereco(job: Job): string {
  const {
    logradouro,
    numero,
    bairro,
    cidade,
    uf,
  } = job.endereco;

  const endereco = [
    logradouro,
    numero,
    bairro,
    cidade,
    uf,
  ].filter(Boolean);

  return endereco.length > 0
    ? endereco.join(', ')
    : 'Endereço não informado';
}

// =====================================================
// ESTILOS
// =====================================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },

  content: {
    flexGrow: 1,
  },

  header: {
    backgroundColor: '#FF6410',
    paddingHorizontal: 20,
    paddingBottom: 25,
  },

  eyebrow: {
    color: '#FFF1E8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    marginTop: 5,
  },

  subtitle: {
    color: '#FFF1E8',
    fontSize: 13,
    marginTop: 5,
  },

  main: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },

  refreshButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
  },

  disabledButton: {
    opacity: 0.5,
  },

  refreshButtonText: {
    color: '#FF6410',
    fontSize: 13,
    fontWeight: '800',
  },

  tabs: {
    gap: 8,
    paddingBottom: 18,
  },

  tab: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    backgroundColor: '#FFFFFF',
  },

  selectedTab: {
    backgroundColor: '#FF6410',
    borderColor: '#FF6410',
  },

  tabText: {
    color: '#555555',
    fontSize: 12,
    fontWeight: '700',
  },

  selectedTabText: {
    color: '#FFFFFF',
  },

  messageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 45,
    paddingHorizontal: 20,
  },

  messageText: {
    color: '#666666',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 10,
  },

  emptyTitle: {
    color: '#222222',
    fontSize: 17,
    fontWeight: '800',
  },

  errorTitle: {
    color: '#C62828',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: '#FF6410',
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 10,
    marginTop: 18,
  },

  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    padding: 16,
    marginBottom: 13,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  categoryBadge: {
    backgroundColor: '#FFF1E8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },

  categoryText: {
    color: '#A53B08',
    fontSize: 11,
    fontWeight: '800',
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },

  statusOpen: {
    backgroundColor: '#E5F5E9',
  },

  statusClosed: {
    backgroundColor: '#EEEEEE',
  },

  statusCancelled: {
    backgroundColor: '#FCE8E8',
  },

  statusText: {
    color: '#444444',
    fontSize: 11,
    fontWeight: '800',
  },

  jobTitle: {
    color: '#222222',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 13,
  },

  address: {
    color: '#666666',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },

  description: {
    color: '#555555',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },

  postedAt: {
    color: '#888888',
    fontSize: 11,
    marginTop: 12,
  },

  detailsButton: {
    backgroundColor: '#FF6410',
    borderRadius: 11,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
  },

  detailsButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});