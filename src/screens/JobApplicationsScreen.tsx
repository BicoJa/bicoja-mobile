import { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BottomNavigation } from '../components/BottomNavigation';

import {
  atualizarStatusCandidatura,
  concluirContratacao,
  avaliarProfissional,
  listarCandidaturasPorVaga,
  listarContratacoesPorVaga,
  type CandidaturaResponseDTO,
  type ContratacaoResponseDTO,
  type StatusCandidatura,
} from '../services/api';

// =====================================================
// PROPRIEDADES
// =====================================================

type JobApplicationsScreenProps = {
  idVaga: number;
  tituloVaga: string;
  onBack: () => void;
  onOpenJobs: () => void;
  onOpenMyJobs: () => void;
  onOpenProfile: () => void;
};

// =====================================================
// TELA DE CANDIDATURAS
// =====================================================

export function JobApplicationsScreen({
  idVaga,
  tituloVaga,
  onBack,
  onOpenJobs,
  onOpenMyJobs,
  onOpenProfile,
}: JobApplicationsScreenProps) {
  const [candidaturas, setCandidaturas] = useState<
    CandidaturaResponseDTO[]
  >([]);

  const [contratacoes, setContratacoes] = useState<
    ContratacaoResponseDTO[]
  >([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [processingId, setProcessingId] = useState<number | null>(null);

  // =====================================================
  // ESTADO DA AVALIAÇÃO
  // =====================================================

  const [notaSelecionada, setNotaSelecionada] = useState<
    Record<number, number>
  >({});

  // =====================================================
  // CARREGAR CANDIDATURAS E CONTRATAÇÕES
  // =====================================================

  const carregarCandidaturas = useCallback(async () => {
    if (!Number.isInteger(idVaga) || idVaga <= 0) {
      setError('O identificador da vaga é inválido.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [resultadoCandidaturas, resultadoContratacoes] =
        await Promise.all([
          listarCandidaturasPorVaga(idVaga),
          listarContratacoesPorVaga(idVaga),
        ]);

      setCandidaturas(resultadoCandidaturas);
      setContratacoes(resultadoContratacoes);
    } catch (err) {
      console.error('Erro ao carregar dados da vaga:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as candidaturas.',
      );
    } finally {
      setLoading(false);
    }
  }, [idVaga]);

  // =====================================================
  // CARREGAMENTO INICIAL
  // =====================================================

  useEffect(() => {
    carregarCandidaturas();
  }, [carregarCandidaturas]);

  // =====================================================
  // ATUALIZAR STATUS DA CANDIDATURA
  // =====================================================

  const alterarStatus = async (
    idCandidatura: number,
    status: Extract<StatusCandidatura, 'ACEITA' | 'RECUSADA'>,
  ) => {
    if (processingId !== null) {
      return;
    }

    try {
      setProcessingId(idCandidatura);

      const resultado = await atualizarStatusCandidatura(
        idCandidatura,
        status,
      );

      setCandidaturas((anteriores) =>
        anteriores.map((candidatura) =>
          candidatura.id === idCandidatura
            ? {
                ...candidatura,
                status: resultado.status,
              }
            : candidatura,
        ),
      );

      if (status === 'ACEITA') {
        Alert.alert(
          'Candidatura aceita!',
          'A notificação com o contrato foi enviada ao profissional. Aguarde o aceite dele.',
        );
      } else {
        Alert.alert(
          'Candidatura recusada',
          'A candidatura foi recusada com sucesso. Uma notificação foi enviada ao profissional.',
        );
      }

      await carregarCandidaturas();
    } catch (err) {
      console.error('Erro ao atualizar candidatura:', err);

      Alert.alert(
        'Não foi possível atualizar',
        err instanceof Error
          ? err.message
          : 'Ocorreu um erro inesperado. Tente novamente.',
      );
    } finally {
      setProcessingId(null);
    }
  };

  // =====================================================
  // CONFIRMAR DECISÃO
  // =====================================================

  const confirmarDecisao = (
    candidatura: CandidaturaResponseDTO,
    status: 'ACEITA' | 'RECUSADA',
  ) => {
    if (processingId !== null) {
      return;
    }

    if (candidatura.status !== 'PENDENTE') {
      return;
    }

    const aceitar = status === 'ACEITA';

    Alert.alert(
      aceitar ? 'Aceitar profissional?' : 'Recusar candidatura?',
      aceitar
        ? `Deseja aceitar a candidatura de ${candidatura.nomeProfissional}? Uma notificação com o contrato será enviada ao profissional.`
        : `Deseja realmente recusar a candidatura de ${candidatura.nomeProfissional}?`,
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: aceitar ? 'Aceitar' : 'Recusar',
          style: aceitar ? 'default' : 'destructive',
          onPress: () => alterarStatus(candidatura.id, status),
        },
      ],
    );
  };

  // =====================================================
  // CONCLUIR CONTRATAÇÃO
  // =====================================================

  const confirmarConclusao = (
    contratacao: ContratacaoResponseDTO,
  ) => {
    if (processingId !== null || contratacao.status !== 'ACEITA') {
      return;
    }

    Alert.alert(
      'Concluir contratação?',
      `Deseja confirmar que o serviço realizado por ${contratacao.nomeProfissional} foi concluído?`,
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: 'Concluir',
          onPress: async () => {
            try {
              setProcessingId(contratacao.id);

              await concluirContratacao(contratacao.id);

              Alert.alert(
                'Contratação concluída!',
                'A contratação foi marcada como concluída. Agora você poderá avaliar o profissional.',
              );

              await carregarCandidaturas();
            } catch (err) {
              console.error('Erro ao concluir contratação:', err);

              Alert.alert(
                'Erro ao concluir',
                err instanceof Error
                  ? err.message
                  : 'Não foi possível concluir a contratação.',
              );
            } finally {
              setProcessingId(null);
            }
          },
        },
      ],
    );
  };

  // =====================================================
  // AVALIAR PROFISSIONAL
  // =====================================================

  const confirmarAvaliacao = (
    contratacao: ContratacaoResponseDTO,
  ) => {
    const nota = notaSelecionada[contratacao.id];

    if (!nota || nota < 1 || nota > 5) {
      Alert.alert(
        'Selecione uma nota',
        'Escolha de 1 a 5 estrelas antes de enviar a avaliação.',
      );
      return;
    }

    if (processingId !== null) {
      return;
    }

    if (contratacao.status !== 'CONCLUIDA') {
      return;
    }

    // Impede avaliar novamente uma contratação já avaliada.
    // Essa informação vem do backend.
    if (contratacao.avaliada) {
      return;
    }

    Alert.alert(
      'Confirmar avaliação',
      `Deseja avaliar ${contratacao.nomeProfissional} com ${nota} ${nota === 1 ? 'estrela' : 'estrelas'}?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Enviar avaliação',
          onPress: async () => {
            try {
              setProcessingId(contratacao.id);

              await avaliarProfissional(
                contratacao.id,
                {
                  nota,
                },
              );

              Alert.alert(
                'Avaliação enviada!',
                'Obrigado por avaliar o profissional.',
              );

              // Busca novamente as contratações no backend.
              // O campo "avaliada" deverá retornar como true.
              await carregarCandidaturas();
            } catch (err) {
              console.error('Erro ao avaliar profissional:', err);

              Alert.alert(
                'Erro ao avaliar',
                err instanceof Error
                  ? err.message
                  : 'Não foi possível enviar a avaliação.',
              );
            } finally {
              setProcessingId(null);
            }
          },
        },
      ],
    );
  };

  // =====================================================
  // FORMATAÇÃO DA AVALIAÇÃO
  // =====================================================

  const formatarAvaliacao = (avaliacao: number | null) => {
    if (avaliacao === null) {
      return 'Ainda não avaliado';
    }

    return `★ ${avaliacao.toFixed(1)} / 5`;
  };

  // =====================================================
  // FORMATAÇÃO DO STATUS DA CANDIDATURA
  // =====================================================

  const obterStatus = (status: StatusCandidatura): string => {
    switch (status) {
      case 'PENDENTE':
        return 'Aguardando análise';

      case 'ACEITA':
        return 'Aceita';

      case 'RECUSADA':
        return 'Recusada';

      case 'CANCELADA':
        return 'Cancelada';

      default:
        return 'Status desconhecido';
    }
  };

  // =====================================================
  // FORMATAÇÃO DO STATUS DA CONTRATAÇÃO
  // =====================================================

  const obterStatusContratacao = (
    status: ContratacaoResponseDTO['status'],
  ): string => {
    switch (status) {
      case 'AGUARDANDO_ACEITE':
        return 'Aguardando aceite do profissional';

      case 'ACEITA':
        return 'Contrato aceito pelo profissional';

      case 'RECUSADA':
        return 'Contrato recusado pelo profissional';

      case 'CONCLUIDA':
        return 'Serviço concluído';

      default:
        return 'Status desconhecido';
    }
  };

  // =====================================================
  // RENDERIZAÇÃO
  // =====================================================

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* CABEÇALHO */}

        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar para os detalhes da vaga"
            onPress={onBack}
            style={styles.backButton}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <Text style={styles.eyebrow}>
            BICO JÁ
          </Text>

          <Text style={styles.title}>
            Candidaturas
          </Text>

          <Text style={styles.subtitle}>
            Profissionais interessados na sua vaga.
          </Text>
        </View>

        <View style={styles.main}>
          {/* IDENTIFICAÇÃO DA VAGA */}

          <View style={styles.jobCard}>
            <Text style={styles.jobLabel}>
              VAGA PUBLICADA
            </Text>

            <Text style={styles.jobTitle}>
              {tituloVaga}
            </Text>

            <Text style={styles.totalApplications}>
              {candidaturas.length}{' '}
              {candidaturas.length === 1
                ? 'candidatura recebida'
                : 'candidaturas recebidas'}
            </Text>
          </View>

          {/* ATUALIZAR */}

          <Pressable
            style={[
              styles.refreshButton,
              (loading || processingId !== null) &&
                styles.disabledButton,
            ]}
            onPress={carregarCandidaturas}
            disabled={loading || processingId !== null}
          >
            <Text style={styles.refreshText}>
              {loading
                ? 'Atualizando...'
                : 'Atualizar candidaturas'}
            </Text>
          </Pressable>

          {/* CARREGAMENTO */}

          {loading && (
            <View style={styles.messageContainer}>
              <ActivityIndicator
                size="large"
                color="#FF6410"
              />

              <Text style={styles.messageText}>
                Carregando candidaturas...
              </Text>
            </View>
          )}

          {/* ERRO */}

          {!loading && error && (
            <View style={styles.messageContainer}>
              <Text style={styles.errorTitle}>
                Não foi possível carregar as candidaturas.
              </Text>

              <Text style={styles.messageText}>
                {error}
              </Text>

              <Pressable
                style={styles.retryButton}
                onPress={carregarCandidaturas}
              >
                <Text style={styles.retryText}>
                  Tentar novamente
                </Text>
              </Pressable>
            </View>
          )}

          {/* LISTA VAZIA */}

          {!loading &&
            !error &&
            candidaturas.length === 0 && (
              <View style={styles.messageContainer}>
                <Text style={styles.emptyTitle}>
                  Nenhuma candidatura recebida.
                </Text>

                <Text style={styles.messageText}>
                  Quando um profissional se candidatar a esta vaga,
                  as informações aparecerão aqui.
                </Text>
              </View>
            )}

          {/* LISTA DE CANDIDATURAS */}

          {!loading &&
            !error &&
            candidaturas.map((candidatura) => {
              const processing =
                processingId === candidatura.id;

              const pending =
                candidatura.status === 'PENDENTE';

              const actionsDisabled =
                processingId !== null;

              const contratacao = contratacoes.find(
                (item) =>
                  item.idProfissional === candidatura.idProfissional &&
                  item.idVaga === candidatura.idVaga,
              );

              const contratacaoEmProcessamento =
                contratacao !== undefined &&
                processingId === contratacao.id;

              const notaAtual =
                contratacao !== undefined
                  ? notaSelecionada[contratacao.id] || 0
                  : 0;

              // Verifica a informação persistida no backend.
              const jaAvaliada = contratacao?.avaliada === true;

              return (
                <View
                  key={candidatura.id}
                  style={styles.candidateCard}
                >
                  {/* PROFISSIONAL */}

                  <View style={styles.candidateHeader}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {candidatura.nomeProfissional
                          ?.charAt(0)
                          ?.toUpperCase() || '?'}
                      </Text>
                    </View>

                    <View style={styles.candidateInfo}>
                      <Text style={styles.candidateName}>
                        {candidatura.nomeProfissional}
                      </Text>

                      <Text style={styles.rating}>
                        {formatarAvaliacao(candidatura.avaliacao)}
                      </Text>
                    </View>
                  </View>

                  {/* STATUS DA CANDIDATURA */}

                  <View style={styles.statusContainer}>
                    <Text style={styles.statusLabel}>
                      STATUS DA CANDIDATURA
                    </Text>

                    <View
                      style={[
                        styles.statusBadge,
                        candidatura.status === 'PENDENTE' &&
                          styles.statusPending,
                        candidatura.status === 'ACEITA' &&
                          styles.statusAccepted,
                        candidatura.status === 'RECUSADA' &&
                          styles.statusRejected,
                        candidatura.status === 'CANCELADA' &&
                          styles.statusCancelled,
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {obterStatus(candidatura.status)}
                      </Text>
                    </View>
                  </View>

                  {/* AÇÕES DA CANDIDATURA */}

                  {pending && (
                    <View style={styles.actions}>
                      <Pressable
                        style={[
                          styles.actionButton,
                          styles.acceptButton,
                          actionsDisabled && styles.disabledButton,
                        ]}
                        disabled={actionsDisabled}
                        onPress={() =>
                          confirmarDecisao(candidatura, 'ACEITA')
                        }
                      >
                        <Text style={styles.acceptText}>
                          {processing
                            ? 'Processando...'
                            : 'Aceitar'}
                        </Text>
                      </Pressable>

                      <Pressable
                        style={[
                          styles.actionButton,
                          styles.rejectButton,
                          actionsDisabled && styles.disabledButton,
                        ]}
                        disabled={actionsDisabled}
                        onPress={() =>
                          confirmarDecisao(candidatura, 'RECUSADA')
                        }
                      >
                        <Text style={styles.rejectText}>
                          Recusar
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {/* STATUS E AÇÕES DA CONTRATAÇÃO */}

                  {contratacao && (
                    <View style={styles.statusContainer}>
                      <Text style={styles.statusLabel}>
                        STATUS DA CONTRATAÇÃO
                      </Text>

                      <View
                        style={[
                          styles.statusBadge,
                          contratacao.status === 'AGUARDANDO_ACEITE' &&
                            styles.statusPending,
                          contratacao.status === 'ACEITA' &&
                            styles.statusAccepted,
                          contratacao.status === 'RECUSADA' &&
                            styles.statusRejected,
                          contratacao.status === 'CONCLUIDA' &&
                            styles.statusCompleted,
                        ]}
                      >
                        <Text style={styles.statusText}>
                          {obterStatusContratacao(contratacao.status)}
                        </Text>
                      </View>

                      {/* CONCLUIR CONTRATAÇÃO */}

                      {contratacao.status === 'ACEITA' && (
                        <Pressable
                          style={[
                            styles.actionButton,
                            styles.acceptButton,
                            styles.concludeButton,
                            actionsDisabled && styles.disabledButton,
                          ]}
                          disabled={actionsDisabled}
                          onPress={() =>
                            confirmarConclusao(contratacao)
                          }
                        >
                          <Text style={styles.acceptText}>
                            {contratacaoEmProcessamento
                              ? 'Concluindo...'
                              : 'Concluir contratação'}
                          </Text>
                        </Pressable>
                      )}

                      {/* AVALIAR PROFISSIONAL */}

                      {contratacao.status === 'CONCLUIDA' &&
                        !jaAvaliada && (
                          <View style={styles.evaluationContainer}>
                            <Text style={styles.evaluationTitle}>
                              Avalie este profissional
                            </Text>

                            <Text style={styles.evaluationSubtitle}>
                              Selecione de 1 a 5 estrelas.
                            </Text>

                            <View style={styles.starsContainer}>
                              {[1, 2, 3, 4, 5].map((estrela) => (
                                <Pressable
                                  key={estrela}
                                  disabled={actionsDisabled}
                                  onPress={() =>
                                    setNotaSelecionada((anteriores) => ({
                                      ...anteriores,
                                      [contratacao.id]: estrela,
                                    }))
                                  }
                                  style={styles.starButton}
                                >
                                  <Text
                                    style={[
                                      styles.star,
                                      estrela <= notaAtual &&
                                        styles.starSelected,
                                    ]}
                                  >
                                    ★
                                  </Text>
                                </Pressable>
                              ))}
                            </View>

                            {notaAtual > 0 && (
                              <Text style={styles.selectedRatingText}>
                                Nota selecionada: {notaAtual}/5
                              </Text>
                            )}

                            <Pressable
                              style={[
                                styles.actionButton,
                                styles.evaluateButton,
                                actionsDisabled && styles.disabledButton,
                              ]}
                              disabled={
                                actionsDisabled || notaAtual === 0
                              }
                              onPress={() =>
                                confirmarAvaliacao(contratacao)
                              }
                            >
                              <Text style={styles.evaluateText}>
                                {contratacaoEmProcessamento
                                  ? 'Enviando avaliação...'
                                  : 'Enviar avaliação'}
                              </Text>
                            </Pressable>
                          </View>
                        )}

                      {/* AVALIAÇÃO JÁ ENVIADA */}

                      {contratacao.status === 'CONCLUIDA' &&
                        jaAvaliada && (
                          <View style={styles.evaluatedMessage}>
                            <Text style={styles.evaluatedText}>
                              ✓ Profissional avaliado!
                            </Text>
                          </View>
                        )}
                    </View>
                  )}

                  {processing && (
                    <ActivityIndicator
                      size="small"
                      color="#FF6410"
                      style={styles.processingIndicator}
                    />
                  )}
                </View>
              );
            })}
        </View>
      </ScrollView>

      {/* NAVEGAÇÃO INFERIOR */}

      <BottomNavigation
        active="myJobs"
        onJobsPress={onOpenJobs}
        onMyJobsPress={onOpenMyJobs}
        onProfilePress={onOpenProfile}
      />
    </View>
  );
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
    paddingBottom: 100,
  },

  header: {
    backgroundColor: '#FF6410',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 25,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 32,
    lineHeight: 35,
  },

  eyebrow: {
    color: '#FFF1E8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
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

  jobCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },

  jobLabel: {
    color: '#888888',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  jobTitle: {
    color: '#222222',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 7,
  },

  totalApplications: {
    color: '#FF6410',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8,
  },

  refreshButton: {
    alignSelf: 'flex-end',
    paddingVertical: 12,
  },

  refreshText: {
    color: '#FF6410',
    fontSize: 12,
    fontWeight: '800',
  },

  messageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },

  messageText: {
    color: '#666666',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },

  emptyTitle: {
    color: '#222222',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },

  errorTitle: {
    color: '#C62828',
    fontSize: 15,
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

  retryText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  candidateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    padding: 16,
    marginBottom: 13,
  },

  candidateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF1E8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#FF6410',
    fontSize: 20,
    fontWeight: '900',
  },

  candidateInfo: {
    flex: 1,
    marginLeft: 12,
  },

  candidateName: {
    color: '#222222',
    fontSize: 16,
    fontWeight: '800',
  },

  rating: {
    color: '#A56B00',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
  },

  statusContainer: {
    marginTop: 16,
  },

  statusLabel: {
    color: '#888888',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 7,
  },

  statusBadge: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 8,
  },

  statusPending: {
    backgroundColor: '#FFF3D6',
  },

  statusAccepted: {
    backgroundColor: '#E5F5E9',
  },

  statusRejected: {
    backgroundColor: '#FCE8E8',
  },

  statusCancelled: {
    backgroundColor: '#EEEEEE',
  },

  statusCompleted: {
    backgroundColor: '#DCEBFA',
  },

  statusText: {
    color: '#444444',
    fontSize: 11,
    fontWeight: '800',
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },

  actionButton: {
    flex: 1,
    minHeight: 43,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  acceptButton: {
    backgroundColor: '#FF6410',
  },

  rejectButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D8D8D8',
  },

  concludeButton: {
    marginTop: 12,
  },

  acceptText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  rejectText: {
    color: '#555555',
    fontSize: 13,
    fontWeight: '800',
  },

  // AVALIAÇÃO

  evaluationContainer: {
    backgroundColor: '#FFF8F2',
    borderWidth: 1,
    borderColor: '#FFE0CC',
    borderRadius: 13,
    padding: 15,
    marginTop: 15,
  },

  evaluationTitle: {
    color: '#222222',
    fontSize: 15,
    fontWeight: '900',
  },

  evaluationSubtitle: {
    color: '#777777',
    fontSize: 12,
    marginTop: 5,
  },

  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 10,
  },

  starButton: {
    paddingHorizontal: 5,
    paddingVertical: 5,
  },

  star: {
    fontSize: 37,
    color: '#D5D5D5',
  },

  starSelected: {
    color: '#FFB300',
  },

  selectedRatingText: {
    color: '#A56B00',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },

  evaluateButton: {
    backgroundColor: '#FF6410',
    marginTop: 8,
  },

  evaluateText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },

  evaluatedMessage: {
    backgroundColor: '#E5F5E9',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },

  evaluatedText: {
    color: '#28643A',
    fontWeight: '800',
    fontSize: 13,
  },

  completedMessage: {
    backgroundColor: '#E5F5E9',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
  },

  completedText: {
    color: '#28643A',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },

  disabledButton: {
    opacity: 0.5,
  },

  processingIndicator: {
    marginTop: 12,
  },
});