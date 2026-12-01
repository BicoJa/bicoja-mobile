import { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BottomNavigation } from '../components/BottomNavigation';
import { JobDetailSection } from '../components/JobDetailSection';
import { PrimaryButton } from '../components/PrimaryButton';

import type { Job, StatusVaga } from '../types';

import {
  criarCandidatura,
  atualizarStatusVaga,
} from '../services/api';

// =====================================================
// TIPOS
// =====================================================

type UserRole = 'trabalhador' | 'contratante';

type JobDetailsScreenProps = {
  job: Job;
  userId: number | null;
  role: UserRole;

  onBack: () => void;
  onOpenMyJobs: () => void;
  onOpenProfile: () => void;
  onOpenChat: () => void;
  onViewApplications: () => void;

  activeNavigation: 'jobs' | 'myJobs';
};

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

// =====================================================
// TELA DE DETALHES
// =====================================================

export function JobDetailsScreen({
  job,
  userId,
  role,
  onBack,
  onOpenMyJobs,
  onOpenProfile,
  onOpenChat,
  onViewApplications,
  activeNavigation,
}: JobDetailsScreenProps) {
  const [sending, setSending] = useState(false);
  const [canceling, setCanceling] = useState(false);

  const isContractor = role === 'contratante';
  const isJobOpen = job.status === 'ABERTA';

  const endereco = [
    job.endereco.logradouro,
    job.endereco.numero,
    job.endereco.complemento,
    job.endereco.bairro,
    job.endereco.cidade,
    job.endereco.uf,
  ]
    .filter(Boolean)
    .join(', ');

  // =====================================================
  // CANDIDATURA
  // =====================================================

  const handleApply = async () => {
    if (sending) {
      return;
    }

    if (!isJobOpen) {
      Alert.alert(
        'Vaga indisponível',
        'Não é possível se candidatar porque esta vaga não está mais aberta.',
      );
      return;
    }

    if (userId === null) {
      Alert.alert(
        'Erro',
        'Não foi possível identificar seu usuário.',
      );
      return;
    }

    const idVaga = Number(job.id);

    if (!Number.isInteger(idVaga) || idVaga <= 0) {
      Alert.alert(
        'Erro',
        'O identificador da vaga é inválido.',
      );
      return;
    }

    try {
      setSending(true);

      await criarCandidatura(idVaga);

      Alert.alert(
        'Candidatura enviada!',
        'Sua candidatura foi registrada com sucesso. Agora é só aguardar a resposta do contratante.',
      );
    } catch (error) {
      Alert.alert(
        'Não foi possível se candidatar',
        error instanceof Error
          ? error.message
          : 'Ocorreu um erro inesperado. Tente novamente.',
      );
    } finally {
      setSending(false);
    }
  };

  // =====================================================
  // CANCELAR VAGA
  // =====================================================

  const handleCancelJob = () => {
    if (canceling) {
      return;
    }

    if (!isJobOpen) {
      Alert.alert(
        'Ação indisponível',
        'Somente vagas abertas podem ser canceladas.',
      );
      return;
    }

    const idVaga = Number(job.id);

    if (!Number.isInteger(idVaga) || idVaga <= 0) {
      Alert.alert(
        'Erro',
        'O identificador da vaga é inválido.',
      );
      return;
    }

    Alert.alert(
      'Cancelar vaga',
      'Tem certeza de que deseja cancelar esta vaga? Essa ação não poderá ser desfeita.',
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: 'Cancelar vaga',
          style: 'destructive',
          onPress: async () => {
            if (canceling) {
              return;
            }

            try {
              setCanceling(true);

              await atualizarStatusVaga(idVaga, {
                status: 'CANCELADA',
              });

              Alert.alert(
                'Vaga cancelada',
                'A vaga foi cancelada com sucesso.',
                [
                  {
                    text: 'OK',
                    onPress: onBack,
                  },
                ],
              );
            } catch (error) {
              Alert.alert(
                'Erro ao cancelar',
                error instanceof Error
                  ? error.message
                  : 'Não foi possível cancelar a vaga. Tente novamente.',
              );
            } finally {
              setCanceling(false);
            }
          },
        },
      ],
    );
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

        <View style={styles.hero}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={onBack}
              style={styles.backButton}
            >
              <Text style={styles.backText}>‹</Text>
            </Pressable>

            <Text style={styles.headerTitle}>
              Detalhes da vaga
            </Text>

            <View style={styles.headerSpacer} />
          </View>

          <Text style={styles.category}>
            {job.category}
          </Text>

          <Text style={styles.title}>
            {job.title}
          </Text>

          <View style={styles.postedRow}>
            <Text style={styles.contractor}>
              {isContractor
                ? 'Vaga publicada por você'
                : `Publicado por ${job.contractor}`}
            </Text>

            <Text style={styles.postedAt}>
              {job.postedAt}
            </Text>
          </View>
        </View>

        {/* CONTEÚDO */}

        <View style={styles.mainContent}>

          {/* IMAGEM */}

          {!!job.imageUrl && (
            <View style={styles.imageFrame}>
              <Image
                accessibilityLabel={`Imagem da vaga: ${job.title}`}
                source={{ uri: job.imageUrl }}
                style={styles.image}
              />
            </View>
          )}

          {/* INFORMAÇÕES DO SERVIÇO */}

          {!isContractor && (
            <View style={styles.highlightCard}>
              <View style={styles.quoteNotice}>
                <Text style={styles.highlightLabel}>
                  MODALIDADE DE ATENDIMENTO
                </Text>

                <Text style={styles.quoteText}>
                  O orçamento é definido após a avaliação do serviço no local.
                </Text>
              </View>

              <View style={styles.scheduleSection}>
                <Text style={styles.highlightLabel}>
                  HORÁRIO
                </Text>

                <Text style={styles.schedule}>
                  {job.schedule}
                </Text>
              </View>
            </View>
          )}

          {/* DESCRIÇÃO */}

          <JobDetailSection title="Descrição do serviço">
            <Text style={styles.body}>
              {job.description}
            </Text>
          </JobDetailSection>

          {/* ENDEREÇO */}

          <JobDetailSection title="Endereço do serviço">
            <Text style={styles.location}>
              {endereco || 'Endereço não informado'}
            </Text>

            {!isContractor && (
              <Text style={styles.distance}>
                Distância aproximada: {job.distance}
              </Text>
            )}
          </JobDetailSection>

          {/* DADOS DO CONTRATANTE */}

          {!isContractor && (
            <JobDetailSection title="Dados do contratante">
              <Text style={styles.subsectionTitle}>
                Contratante
              </Text>

              <Text style={styles.location}>
                {job.contractor}
              </Text>

              <Text style={styles.distance}>
                Aguarde o retorno do contratante após enviar sua candidatura.
              </Text>
            </JobDetailSection>
          )}

          {/* AÇÕES DO PROFISSIONAL */}

          {!isContractor && (
            <View style={styles.application}>

              {isJobOpen ? (
                <>
                  <PrimaryButton
                    title={
                      sending
                        ? 'Enviando candidatura...'
                        : 'Candidatar-se à vaga'
                    }
                    onPress={handleApply}
                    disabled={sending}
                  />

                  {sending && (
                    <ActivityIndicator
                      size="small"
                      color="#FF6410"
                      style={styles.loading}
                    />
                  )}

                  <View style={styles.chatAction}>
                    <PrimaryButton
                      title="Conversar por texto"
                      variant="secondary"
                      onPress={onOpenChat}
                    />
                  </View>
                </>
              ) : (
                <View style={styles.unavailableNotice}>
                  <Text style={styles.unavailableTitle}>
                    Vaga {getStatusLabel(job.status).toLowerCase()}
                  </Text>

                  <Text style={styles.unavailableText}>
                    Esta vaga não está mais recebendo candidaturas.
                  </Text>
                </View>
              )}

            </View>
          )}

          {/* AÇÕES DO CONTRATANTE */}

          {isContractor && (
            <View style={styles.application}>

              <View style={styles.ownerNotice}>
                <Text style={styles.ownerNoticeTitle}>
                  Sua publicação
                </Text>

                <Text style={styles.ownerNoticeText}>
                  Aqui você pode acompanhar as candidaturas e gerenciar
                  o andamento da sua vaga.
                </Text>

                <Text style={styles.statusText}>
                  Status: {getStatusLabel(job.status)}
                </Text>
              </View>

              <PrimaryButton
                title="Ver candidaturas"
                onPress={onViewApplications}
              />

              {isJobOpen && (
                <View style={styles.cancelAction}>
                  <PrimaryButton
                    title={
                      canceling
                        ? 'Cancelando vaga...'
                        : 'Cancelar vaga'
                    }
                    variant="secondary"
                    onPress={handleCancelJob}
                    disabled={canceling}
                  />
                </View>
              )}

              {canceling && (
                <ActivityIndicator
                  size="small"
                  color="#FF6410"
                  style={styles.loading}
                />
              )}

            </View>
          )}

        </View>
      </ScrollView>

      {/* NAVEGAÇÃO */}

      <BottomNavigation
        active={activeNavigation}
        onJobsPress={onBack}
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
    backgroundColor: '#F1F1F1',
  },

  content: {
    flexGrow: 1,
    paddingBottom: 20,
  },

  hero: {
    backgroundColor: '#FF6410',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 22,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 32,
    lineHeight: 35,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  headerSpacer: {
    width: 40,
  },

  category: {
    color: '#FFF2E8',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '900',
    marginTop: 4,
  },

  contractor: {
    flex: 1,
    color: '#FFF2E8',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    marginTop: 5,
  },

  postedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  postedAt: {
    color: '#FFF2E8',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
    marginLeft: 8,
  },

  mainContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },

  imageFrame: {
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    backgroundColor: '#D7C4B2',
  },

  image: {
    width: '100%',
    height: 180,
  },

  highlightCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    backgroundColor: '#FFFFFF',
    padding: 14,
    marginTop: 14,
  },

  quoteNotice: {
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#FF6410',
    backgroundColor: '#F7F7F7',
    padding: 12,
  },

  highlightLabel: {
    color: '#5A5A5A',
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.8,
    fontWeight: '800',
  },

  quoteText: {
    color: '#333333',
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    marginTop: 5,
  },

  scheduleSection: {
    borderTopWidth: 1,
    borderTopColor: '#E7E7E7',
    marginTop: 12,
    paddingTop: 11,
  },

  schedule: {
    color: '#171717',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    marginTop: 5,
  },

  body: {
    color: '#333333',
    fontSize: 14,
    lineHeight: 21,
  },

  location: {
    color: '#171717',
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },

  distance: {
    color: '#5A5A5A',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },

  subsectionTitle: {
    color: '#5A5A5A',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
  },

  application: {
    marginTop: 22,
    marginBottom: 12,
  },

  chatAction: {
    marginTop: 10,
  },

  cancelAction: {
    marginTop: 10,
  },

  loading: {
    marginTop: 10,
  },

  ownerNotice: {
    backgroundColor: '#FFF1E8',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },

  ownerNoticeTitle: {
    color: '#A53B08',
    fontSize: 15,
    fontWeight: '800',
  },

  ownerNoticeText: {
    color: '#555555',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },

  statusText: {
    color: '#A53B08',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 10,
  },

  unavailableNotice: {
    backgroundColor: '#EEEEEE',
    borderRadius: 14,
    padding: 16,
  },

  unavailableTitle: {
    color: '#333333',
    fontSize: 15,
    fontWeight: '800',
  },

  unavailableText: {
    color: '#666666',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
});