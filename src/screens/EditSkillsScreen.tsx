import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
  HabilidadeResponseDTO,
} from '../services/api';

type EditSkillsScreenProps = {
  skills: string[];
  onSave: (habilidadesIds: number[]) => void;
  onCancel: () => void;
};

export function EditSkillsScreen({
  skills,
  onSave,
  onCancel,
}: EditSkillsScreenProps) {
  const [habilidades, setHabilidades] = useState<HabilidadeResponseDTO[]>([]);
  const [habilidadesSelecionadas, setHabilidadesSelecionadas] = useState<
    number[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    carregarHabilidades();
  }, []);

  async function carregarHabilidades() {
    try {
      setLoading(true);
      setError('');

      const resposta = await listarHabilidades();

      setHabilidades(resposta);

      // Identifica as habilidades que o profissional já possui.
      const nomesAtuais = new Set(
        skills.map((skill) => skill.trim().toLocaleLowerCase('pt-BR')),
      );

      const idsAtuais = resposta
        .filter((habilidade) =>
          nomesAtuais.has(
            habilidade.nome.trim().toLocaleLowerCase('pt-BR'),
          ),
        )
        .map((habilidade) => habilidade.id);

      setHabilidadesSelecionadas(idsAtuais);
    } catch (err) {
      setError('Não foi possível carregar as habilidades.');
    } finally {
      setLoading(false);
    }
  }

  function alternarHabilidade(id: number) {
    setHabilidadesSelecionadas((atuais) => {
      if (atuais.includes(id)) {
        return atuais.filter((item) => item !== id);
      }

      return [...atuais, id];
    });

    setError('');
  }

  function handleSave() {
    if (habilidadesSelecionadas.length === 0) {
      setError('Selecione pelo menos uma habilidade.');
      return;
    }

    onSave(habilidadesSelecionadas);
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoiding}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandWrap}>
            <BrandWordmark />
          </View>

          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              Alterar habilidades
            </Text>

            <Text style={styles.subtitle}>
              Mantenha seus serviços atualizados no perfil.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Suas habilidades
            </Text>

            <Text style={styles.sectionHint}>
              Selecione as habilidades que você oferece.
            </Text>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF6410" />
                <Text style={styles.loadingText}>
                  Carregando habilidades...
                </Text>
              </View>
            ) : habilidades.length > 0 ? (
              <View style={styles.skillList}>
                {habilidades.map((habilidade) => {
                  const selecionada = habilidadesSelecionadas.includes(
                    habilidade.id,
                  );

                  return (
                    <Pressable
                      key={habilidade.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selecionada }}
                      onPress={() => alternarHabilidade(habilidade.id)}
                      style={[
                        styles.skillChip,
                        selecionada && styles.skillChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.skillLabel,
                          selecionada && styles.skillLabelSelected,
                        ]}
                      >
                        {selecionada ? '✓  ' : ''}
                        {habilidade.nome}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : !error ? (
              <Text style={styles.emptyState}>
                Nenhuma habilidade cadastrada no sistema.
              </Text>
            ) : null}

            {!loading && (
              <Text style={styles.selectedCount}>
                {habilidadesSelecionadas.length} habilidade(s) selecionada(s)
              </Text>
            )}

            {error ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {error}
              </Text>
            ) : null}

            {!loading && (
              <Pressable
                accessibilityRole="button"
                onPress={carregarHabilidades}
                style={({ pressed }) => [
                  styles.reloadButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.reloadText}>
                  Atualizar lista
                </Text>
              </Pressable>
            )}

            <View style={styles.actions}>
              <PrimaryButton
                title="Salvar alterações"
                onPress={handleSave}
                backgroundColor="#FF6410"
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancelar e voltar ao perfil"
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.cancelText}>
                  Cancelar
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FF5A00',
  },
  keyboardAvoiding: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 32,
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
    paddingTop: 20,
    paddingBottom: 14,
    shadowColor: '#1B1B1B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 15,
    elevation: 4,
  },
  sectionTitle: {
    color: '#26344B',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  sectionHint: {
    color: '#6A6A6A',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  skillList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  skillChip: {
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: '#F2F2F2',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: 13,
  },
  skillChipSelected: {
    backgroundColor: '#FFF1E8',
    borderColor: '#FF6410',
  },
  skillLabel: {
    color: '#555555',
    fontSize: 13,
    fontWeight: '700',
  },
  skillLabelSelected: {
    color: '#8F350C',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  loadingText: {
    color: '#777777',
    fontSize: 13,
    marginTop: 10,
  },
  emptyState: {
    color: '#777777',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 14,
  },
  selectedCount: {
    color: '#555555',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 18,
  },
  errorText: {
    color: '#B3261E',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
  },
  reloadButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
  },
  reloadText: {
    color: '#FF6410',
    fontSize: 13,
    fontWeight: '700',
  },
  actions: {
    marginTop: 14,
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    marginTop: 6,
  },
  cancelText: {
    color: '#FF6410',
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});