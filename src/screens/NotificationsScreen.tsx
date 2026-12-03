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

import { BrandWordmark } from '../components/BrandWordmark';

import {
  listarNotificacoes,
  marcarNotificacaoComoLida,
  listarContratacoesPorStatus,
  atualizarStatusContratacao,
  type NotificacaoResponseDTO,
  type ContratacaoResponseDTO,
} from '../services/api';

type UserRole = 'trabalhador' | 'contratante';

type NotificationsScreenProps = {
  onBack: () => void;
  role: UserRole;
};

export function NotificationsScreen({
  onBack,
  role,
}: NotificationsScreenProps) {

  const [notifications, setNotifications] = useState<
    NotificacaoResponseDTO[]
  >([]);

  const [contracts, setContracts] = useState<
    ContratacaoResponseDTO[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [processingNotificationId, setProcessingNotificationId] =
    useState<number | null>(null);

  const [processingContractId, setProcessingContractId] =
    useState<number | null>(null);

  const unreadCount = notifications.filter(
    (notification) => !notification.lida
  ).length;


  // ============================================
  // FORMATAÇÃO DA DATA
  // ============================================

  const formatarData = (data: string): string => {

    const date = new Date(data);

    if (Number.isNaN(date.getTime())) {
      return data;
    }

    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };


  // ============================================
  // CARREGAR NOTIFICAÇÕES
  // ============================================

  const carregarNotificacoes = useCallback(async () => {

    try {

      setError(null);

      const resultado = await listarNotificacoes();

      setNotifications(resultado);

    } catch (err) {

      const mensagem =
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as notificações.';

      setError(mensagem);

    }

  }, []);


  // ============================================
  // CARREGAR CONTRATOS PENDENTES
  // ============================================

  const carregarContratos = useCallback(async () => {

    if (role !== 'trabalhador') {
      setContracts([]);
      return;
    }

    try {

      const resultado = await listarContratacoesPorStatus(
        'AGUARDANDO_ACEITE'
      );

      setContracts(resultado);

    } catch (err) {

      const mensagem =
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os contratos.';

      Alert.alert('Atenção', mensagem);

    }

  }, [role]);


  // ============================================
  // ATUALIZAR TELA
  // ============================================

  const carregarDados = useCallback(async () => {

    await Promise.all([
      carregarNotificacoes(),
      carregarContratos(),
    ]);

  }, [carregarNotificacoes, carregarContratos]);


  useEffect(() => {

    const iniciar = async () => {

      setLoading(true);

      await carregarDados();

      setLoading(false);

    };

    iniciar();

  }, [carregarDados]);


  const atualizarTela = async () => {

    setRefreshing(true);

    await carregarDados();

    setRefreshing(false);

  };


  // ============================================
  // MARCAR NOTIFICAÇÃO COMO LIDA
  // ============================================

  const marcarComoLida = async (id: number) => {

    if (processingNotificationId !== null) {
      return;
    }

    try {

      setProcessingNotificationId(id);

      const resultado = await marcarNotificacaoComoLida(id);

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id
            ? resultado
            : notification
        )
      );

    } catch (err) {

      const mensagem =
        err instanceof Error
          ? err.message
          : 'Não foi possível marcar a notificação como lida.';

      Alert.alert('Erro', mensagem);

    } finally {

      setProcessingNotificationId(null);

    }

  };


  // ============================================
  // MARCAR TODAS COMO LIDAS
  // ============================================

  const marcarTodasComoLidas = async () => {

    const pendentes = notifications.filter(
      (notification) => !notification.lida
    );

    if (pendentes.length === 0) {
      return;
    }

    try {

      const resultados = await Promise.allSettled(
        pendentes.map((notification) =>
          marcarNotificacaoComoLida(notification.id)
        )
      );

      const houveFalha = resultados.some(
        (resultado) => resultado.status === 'rejected'
      );

      await carregarNotificacoes();

      if (houveFalha) {

        Alert.alert(
          'Atenção',
          'Algumas notificações não puderam ser marcadas como lidas.'
        );

      }

    } catch {

      Alert.alert(
        'Erro',
        'Não foi possível atualizar as notificações.'
      );

    }

  };


  // ============================================
  // ACEITAR OU RECUSAR CONTRATO
  // ============================================

  const alterarStatusContrato = async (
    contrato: ContratacaoResponseDTO,
    status: 'ACEITA' | 'RECUSADA'
  ) => {

    if (processingContractId !== null) {
      return;
    }

    try {

      setProcessingContractId(contrato.id);

      await atualizarStatusContratacao(
        contrato.id,
        status
      );

      setContracts((current) =>
        current.filter(
          (item) => item.id !== contrato.id
        )
      );

      Alert.alert(
        status === 'ACEITA'
          ? 'Contrato aceito!'
          : 'Contrato recusado.',
        status === 'ACEITA'
          ? 'Você aceitou a contratação. Agora poderá acompanhar os detalhes do serviço.'
          : 'Você recusou a contratação.'
      );

    } catch (err) {

      const mensagem =
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o contrato.';

      Alert.alert('Erro', mensagem);

    } finally {

      setProcessingContractId(null);

    }

  };


  // ============================================
  // CONFIRMAR DECISÃO
  // ============================================

  const confirmarDecisao = (
    contrato: ContratacaoResponseDTO,
    status: 'ACEITA' | 'RECUSADA'
  ) => {

    const aceitar = status === 'ACEITA';

    Alert.alert(
      aceitar ? 'Aceitar contrato?' : 'Recusar contrato?',
      aceitar
        ? 'Deseja realmente aceitar esta contratação?'
        : 'Tem certeza de que deseja recusar esta contratação?',
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: aceitar ? 'Aceitar' : 'Recusar',
          style: aceitar ? 'default' : 'destructive',
          onPress: () => {
            alterarStatusContrato(contrato, status);
          },
        },
      ]
    );

  };


  // ============================================
  // TELA
  // ============================================

  return (

    <View style={styles.screen}>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.brandWrap}>
          <BrandWordmark />
        </View>


        <View style={styles.header}>

          <Text style={styles.title}>
            Notificações
          </Text>

          <Text style={styles.subtitle}>
            Acompanhe as novidades dos seus serviços.
          </Text>

        </View>


        {loading ? (

          <View style={styles.loadingContainer}>

            <ActivityIndicator
              size="large"
              color="#FFFFFF"
            />

            <Text style={styles.loadingText}>
              Carregando informações...
            </Text>

          </View>

        ) : (

          <>

            {/* ================================= */}
            {/* CONTRATOS PENDENTES               */}
            {/* ================================= */}

            {role === 'trabalhador' && (

              <View style={styles.card}>

                <Text style={styles.cardTitle}>
                  Contratos aguardando aceite
                </Text>

                <Text style={styles.cardSubtitle}>
                  Confira as propostas recebidas.
                </Text>


                {contracts.length === 0 ? (

                  <View style={styles.emptyState}>

                    <Text style={styles.emptyTitle}>
                      Nenhum contrato pendente
                    </Text>

                    <Text style={styles.emptyDescription}>
                      Quando um contratante enviar uma proposta,
                      ela aparecerá aqui.
                    </Text>

                  </View>

                ) : (

                  contracts.map((contrato, index) => (

                    <View key={contrato.id}>

                      {index > 0 && (
                        <View style={styles.divider} />
                      )}

                      <View style={styles.contractItem}>

                        <Text style={styles.contractTitle}>
                          {contrato.tituloVaga}
                        </Text>

                        <Text style={styles.contractDescription}>
                          Contratante: {contrato.nomeContratante}
                        </Text>

                        <Text style={styles.contractDescription}>
                          Data: {formatarData(contrato.dataContratacao)}
                        </Text>

                        <View style={styles.pendingBadge}>

                          <Text style={styles.pendingBadgeText}>
                            Aguardando seu aceite
                          </Text>

                        </View>


                        <View style={styles.contractActions}>

                          <Pressable
                            disabled={
                              processingContractId !== null
                            }
                            onPress={() =>
                              confirmarDecisao(
                                contrato,
                                'ACEITA'
                              )
                            }
                            style={({ pressed }) => [
                              styles.acceptButton,
                              pressed && styles.pressed,
                              processingContractId !== null &&
                                styles.disabledButton,
                            ]}
                          >

                            <Text style={styles.acceptButtonText}>
                              Aceitar
                            </Text>

                          </Pressable>


                          <Pressable
                            disabled={
                              processingContractId !== null
                            }
                            onPress={() =>
                              confirmarDecisao(
                                contrato,
                                'RECUSADA'
                              )
                            }
                            style={({ pressed }) => [
                              styles.rejectButton,
                              pressed && styles.pressed,
                              processingContractId !== null &&
                                styles.disabledButton,
                            ]}
                          >

                            <Text style={styles.rejectButtonText}>
                              Recusar
                            </Text>

                          </Pressable>

                        </View>


                        {processingContractId === contrato.id && (

                          <ActivityIndicator
                            color="#FF5A00"
                            style={styles.processingIndicator}
                          />

                        )}

                      </View>

                    </View>

                  ))

                )}

              </View>

            )}


            {/* ================================= */}
            {/* NOTIFICAÇÕES                      */}
            {/* ================================= */}

            <View style={styles.card}>

              <View style={styles.cardHeader}>

                <View>

                  <Text style={styles.cardTitle}>
                    Recentes
                  </Text>

                  <Text style={styles.cardSubtitle}>

                    {unreadCount > 0
                      ? `${unreadCount} não ${unreadCount === 1 ? 'lida' : 'lidas'}`
                      : 'Tudo em dia'}

                  </Text>

                </View>


                <Pressable
                  disabled={unreadCount === 0}
                  onPress={marcarTodasComoLidas}
                  style={({ pressed }) => [
                    styles.markAllButton,
                    unreadCount === 0 &&
                      styles.disabledButton,
                    pressed && styles.pressed,
                  ]}
                >

                  <Text style={styles.markAllLabel}>
                    Marcar todas como lidas
                  </Text>

                </Pressable>

              </View>


              {error ? (

                <View style={styles.emptyState}>

                  <Text style={styles.errorText}>
                    {error}
                  </Text>

                  <Pressable
                    onPress={carregarNotificacoes}
                    style={styles.retryButton}
                  >

                    <Text style={styles.retryButtonText}>
                      Tentar novamente
                    </Text>

                  </Pressable>

                </View>

              ) : notifications.length === 0 ? (

                <View style={styles.emptyState}>

                  <Text style={styles.emptyTitle}>
                    Sem notificações
                  </Text>

                  <Text style={styles.emptyDescription}>
                    Quando houver novidades, elas aparecerão aqui.
                  </Text>

                </View>

              ) : (

                notifications.map((notification, index) => (

                  <View key={notification.id}>

                    {index > 0 && (
                      <View style={styles.divider} />
                    )}

                    <Pressable
                      disabled={
                        notification.lida ||
                        processingNotificationId !== null
                      }
                      onPress={() =>
                        marcarComoLida(notification.id)
                      }
                      style={({ pressed }) => [

                        styles.notification,

                        !notification.lida &&
                          styles.unreadNotification,

                        pressed && styles.pressed,

                      ]}
                    >

                      <View style={styles.indicatorColumn}>

                        <View
                          style={[
                            styles.readIndicator,
                            notification.lida &&
                              styles.readIndicatorRead,
                          ]}
                        />

                      </View>


                      <View style={styles.notificationCopy}>

                        <View style={styles.notificationTitleRow}>

                          <Text style={styles.notificationTitle}>
                            Notificação
                          </Text>

                          {!notification.lida && (

                            <Text style={styles.unreadLabel}>
                              Nova
                            </Text>

                          )}

                        </View>


                        <Text style={styles.description}>
                          {notification.mensagem}
                        </Text>


                        <Text style={styles.time}>
                          {formatarData(notification.dataCriacao)}
                        </Text>

                      </View>

                    </Pressable>

                  </View>

                ))

              )}

            </View>

          </>

        )}


        <Pressable
          onPress={atualizarTela}
          disabled={refreshing || loading}
          style={({ pressed }) => [
            styles.refreshButton,
            pressed && styles.pressed,
          ]}
        >

          <Text style={styles.refreshLabel}>
            {refreshing
              ? 'Atualizando...'
              : 'Atualizar informações'}
          </Text>

        </Pressable>


        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={onBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
        >

          <Text style={styles.backLabel}>
            Voltar
          </Text>

        </Pressable>

      </ScrollView>

    </View>

  );

}


// ============================================
// ESTILOS
// ============================================

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: '#FF5A00',
  },

  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
  },

  brandWrap: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 18,
  },

  header: {
    alignItems: 'center',
    marginBottom: 18,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    textAlign: 'center',
  },

  subtitle: {
    color: '#FFF1E8',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    marginBottom: 16,
    elevation: 4,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 12,
  },

  cardTitle: {
    color: '#26344B',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },

  cardSubtitle: {
    color: '#777777',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    marginTop: 3,
  },

  markAllButton: {
    maxWidth: '52%',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },

  markAllLabel: {
    color: '#C4490D',
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    textAlign: 'right',
  },

  notification: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 12,
  },

  unreadNotification: {
    backgroundColor: '#FFF8F3',
  },

  indicatorColumn: {
    width: 20,
    alignItems: 'center',
    paddingTop: 5,
  },

  readIndicator: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#FF6410',
  },

  readIndicatorRead: {
    backgroundColor: '#D5D5D5',
  },

  notificationCopy: {
    flex: 1,
  },

  notificationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  notificationTitle: {
    flex: 1,
    color: '#26344B',
    fontSize: 14,
    fontWeight: '800',
  },

  unreadLabel: {
    color: '#C4490D',
    fontSize: 10,
    fontWeight: '800',
  },

  description: {
    color: '#5E5E5E',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },

  time: {
    color: '#858585',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
  },

  contractItem: {
    paddingVertical: 16,
  },

  contractTitle: {
    color: '#26344B',
    fontSize: 15,
    fontWeight: '800',
  },

  contractDescription: {
    color: '#5E5E5E',
    fontSize: 12,
    marginTop: 6,
  },

  pendingBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF0E5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 12,
  },

  pendingBadgeText: {
    color: '#C4490D',
    fontSize: 11,
    fontWeight: '800',
  },

  contractActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },

  acceptButton: {
    flex: 1,
    backgroundColor: '#FF5A00',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },

  acceptButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  rejectButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D9534F',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },

  rejectButtonText: {
    color: '#D9534F',
    fontSize: 13,
    fontWeight: '800',
  },

  processingIndicator: {
    marginTop: 12,
  },

  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 28,
  },

  emptyTitle: {
    color: '#26344B',
    fontSize: 15,
    fontWeight: '800',
  },

  emptyDescription: {
    color: '#6A6A6A',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6,
  },

  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },

  loadingText: {
    color: '#FFFFFF',
    fontSize: 13,
    marginTop: 12,
  },

  errorText: {
    color: '#D9534F',
    fontSize: 13,
    textAlign: 'center',
  },

  retryButton: {
    marginTop: 12,
    padding: 10,
  },

  retryButtonText: {
    color: '#C4490D',
    fontWeight: '800',
  },

  refreshButton: {
    alignSelf: 'center',
    padding: 12,
  },

  refreshLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  backButton: {
    alignSelf: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
  },

  backLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.45,
  },

  pressed: {
    opacity: 0.75,
  },

});