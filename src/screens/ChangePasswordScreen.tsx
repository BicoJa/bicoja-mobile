import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { BrandWordmark } from '../components/BrandWordmark';
import { PrimaryButton } from '../components/PrimaryButton';

export type ChangePasswordValues = {
  currentPassword: string;
  newPassword: string;
};

type ChangePasswordScreenProps = {
  onSave: (values: ChangePasswordValues) => void;
  onCancel: () => void;
};

type PasswordField =
  | 'currentPassword'
  | 'newPassword'
  | 'confirmPassword';

type FormErrors = Partial<Record<PasswordField, string>>;

// =====================================================
// TELA
// =====================================================

export function ChangePasswordScreen({
  onSave,
  onCancel,
}: ChangePasswordScreenProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const validate = (): FormErrors => {
    const errors: FormErrors = {};

    if (!currentPassword.trim()) {
      errors.currentPassword = 'Informe sua senha atual.';
    }

    if (!newPassword) {
      errors.newPassword = 'Informe a nova senha.';
    } else if (newPassword.length < 8 || newPassword.length > 72) {
      errors.newPassword =
        'A nova senha deve ter entre 8 e 72 caracteres.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirme sua nova senha.';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'As senhas não coincidem.';
    }

    return errors;
  };

  const errors = submitted ? validate() : {};

  const handleSubmit = () => {
    setSubmitted(true);

    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    onSave({
      currentPassword,
      newPassword,
    });
  };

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
              Alterar senha
            </Text>

            <Text style={styles.subtitle}>
              Informe sua senha atual e escolha uma nova senha.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Senha atual</Text>

              <TextInput
                accessibilityLabel="Senha atual"
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setCurrentPassword}
                placeholder="Digite sua senha atual"
                placeholderTextColor="#8A8A8A"
                returnKeyType="next"
                secureTextEntry
                style={styles.input}
                value={currentPassword}
              />

              {errors.currentPassword && (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {errors.currentPassword}
                </Text>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nova senha</Text>

              <TextInput
                accessibilityLabel="Nova senha"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={72}
                onChangeText={setNewPassword}
                placeholder="Digite sua nova senha"
                placeholderTextColor="#8A8A8A"
                returnKeyType="next"
                secureTextEntry
                style={styles.input}
                value={newPassword}
              />

              {errors.newPassword && (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {errors.newPassword}
                </Text>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirme a nova senha</Text>

              <TextInput
                accessibilityLabel="Confirme a nova senha"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={72}
                onChangeText={setConfirmPassword}
                onSubmitEditing={handleSubmit}
                placeholder="Digite novamente a nova senha"
                placeholderTextColor="#8A8A8A"
                returnKeyType="done"
                secureTextEntry
                style={styles.input}
                value={confirmPassword}
              />

              {errors.confirmPassword && (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {errors.confirmPassword}
                </Text>
              )}
            </View>

            <PrimaryButton
              title="Atualizar senha"
              onPress={handleSubmit}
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
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// =====================================================
// ESTILOS
// =====================================================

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
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#26344B',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderRadius: 14,
    color: '#1D1D1D',
    fontSize: 15,
    fontWeight: '600',
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: {
    color: '#B3261E',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    marginTop: 8,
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