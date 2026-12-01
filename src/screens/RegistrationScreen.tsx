import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BrandWordmark } from '../components/BrandWordmark';
import { PrimaryButton } from '../components/PrimaryButton';

import {
  listarHabilidades,
  type HabilidadeResponseDTO,
} from '../services/api';

type RegistrationScreenProps = {
  role: 'trabalhador' | 'contratante';
  onBack: () => void;

  // Nomes dos serviços e IDs das habilidades.
  onContinue: (
    selectedServices: string[],
    habilidadesIds: number[],
  ) => void;
};

const SERVICES = [
  { label: 'Eletricista', icon: '⚡' },
  { label: 'Encanador', icon: '🔧' },
  { label: 'Pedreiro', icon: '🧱' },
  { label: 'Gesseiro', icon: '🏠' },
  { label: 'Pintor', icon: '🎨' },
];

function getServiceIcon(nome: string): string {
  const service = SERVICES.find(
    (item) => item.label.toLowerCase() === nome.toLowerCase(),
  );

  return service?.icon ?? '🛠️';
}

export function RegistrationScreen({
  role,
  onBack,
  onContinue,
}: RegistrationScreenProps) {
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [habilidades, setHabilidades] = useState<HabilidadeResponseDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isContractor = role === 'contratante';

  const servicesError = submitted && selectedServices.length === 0;

  // ============================================
  // BUSCAR HABILIDADES DO BACKEND
  // ============================================

  useEffect(() => {
    if (isContractor) {
      return;
    }

    let active = true;

    const carregarHabilidades = async () => {
      try {
        setLoading(true);

        const resultado = await listarHabilidades();

        if (active) {
          setHabilidades(resultado);
        }
      } catch (error) {
        console.error('Erro ao carregar habilidades:', error);

        if (active) {
          Alert.alert(
            'Erro',
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar as habilidades.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    carregarHabilidades();

    return () => {
      active = false;
    };
  }, [isContractor]);

  // ============================================
  // SELECIONAR SERVIÇOS
  // ============================================

  const toggleService = (service: string) => {
    setSelectedServices((current) =>
      current.includes(service)
        ? current.filter((item) => item !== service)
        : isContractor
          ? [service]
          : [...current, service],
    );
  };

  // ============================================
  // CONTINUAR
  // ============================================

  const handleContinue = () => {
    setSubmitted(true);

    if (selectedServices.length === 0) {
      return;
    }

    // Para profissional, converte os nomes selecionados
    // nos respectivos IDs cadastrados no banco.
    const habilidadesIds = isContractor
      ? []
      : habilidades
          .filter((habilidade) =>
            selectedServices.includes(habilidade.nome),
          )
          .map((habilidade) => habilidade.id);

    if (!isContractor && habilidadesIds.length === 0) {
      Alert.alert(
        'Atenção',
        'Selecione pelo menos uma habilidade válida.',
      );
      return;
    }

    onContinue(selectedServices, habilidadesIds);
  };

  // ============================================
  // SERVIÇOS EXIBIDOS
  // ============================================

  const servicesToDisplay = isContractor
    ? SERVICES.map((service) => ({
        id: service.label,
        label: service.label,
        icon: service.icon,
      }))
    : habilidades.map((habilidade) => ({
        id: String(habilidade.id),
        label: habilidade.nome,
        icon: getServiceIcon(habilidade.nome),
      }));

  return (
    <LinearGradient
      colors={['#FF4F00', '#FF7900', '#FFE956']}
      locations={[0, 0.56, 1]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.gradient}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoiding}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar para a escolha de perfil"
            onPress={onBack}
            hitSlop={10}
            style={styles.backButton}
          >
            <Text style={styles.backLabel}>‹ Voltar</Text>
          </Pressable>

          <View style={styles.brand}>
            <BrandWordmark />
          </View>

          <View style={styles.heading}>
            <Text style={styles.title}>Vamos criar seu perfil</Text>

            <Text style={styles.roleTitle}>
              {isContractor ? 'Contratante' : 'Profissional'}
            </Text>
          </View>

          <View style={styles.servicesSection}>
            <Text style={styles.sectionTitle}>
              {isContractor
                ? 'Qual serviço você quer contratar?'
                : 'Qual serviço você faz?'}
            </Text>

            <Text style={styles.sectionHint}>
              {isContractor
                ? 'Selecione o serviço desejado.'
                : 'Selecione uma ou mais opções.'}
            </Text>

            {loading ? (
              <ActivityIndicator
                size="large"
                color="#FFFFFF"
                style={styles.loader}
              />
            ) : (
              <View style={styles.serviceGrid}>
                {servicesToDisplay.map(({ id, label, icon }) => {
                  const selected = selectedServices.includes(label);

                  return (
                    <Pressable
                      key={id}
                      accessibilityRole={
                        isContractor ? 'radio' : 'checkbox'
                      }
                      accessibilityState={
                        isContractor
                          ? { selected }
                          : { checked: selected }
                      }
                      onPress={() => toggleService(label)}
                      style={[
                        styles.serviceCard,
                        selected && styles.serviceCardSelected,
                      ]}
                    >
                      <Text style={styles.serviceIcon}>{icon}</Text>

                      <Text
                        style={[
                          styles.serviceLabel,
                          selected && styles.serviceLabelSelected,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {!loading &&
              !isContractor &&
              habilidades.length === 0 && (
                <Text style={styles.errorText}>
                  Nenhuma habilidade disponível no momento.
                </Text>
              )}

            {servicesError && (
              <Text accessibilityRole="alert" style={styles.errorText}>
                Selecione pelo menos um serviço.
              </Text>
            )}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            title="Próximo"
            onPress={handleContinue}
            disabled={loading || (!isContractor && habilidades.length === 0)}
          />
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 12,
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 30,
    justifyContent: 'center',
  },
  backLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  brand: {
    alignItems: 'center',
    marginBottom: 12,
  },
  heading: {
    alignItems: 'center',
    marginBottom: 18,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    textAlign: 'center',
  },
  roleTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  servicesSection: {
    marginTop: 18,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  sectionHint: {
    color: '#FFF5E8',
    fontSize: 12,
    marginTop: 2,
    marginBottom: 10,
  },
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  serviceCard: {
    width: '48%',
    minHeight: 78,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  serviceCardSelected: {
    borderColor: '#A73C0D',
    backgroundColor: '#FFF0D8',
  },
  serviceIcon: {
    fontSize: 26,
  },
  serviceLabel: {
    color: '#75503D',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  serviceLabelSelected: {
    color: '#A73C0D',
  },
  loader: {
    marginVertical: 30,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
  },
});