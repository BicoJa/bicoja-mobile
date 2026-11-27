import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Job } from './src/types';
import {
  ChangePhoneScreen,
  type ChangePhoneValues,
} from './src/screens/ChangePhoneScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { CreateJobScreen, type CreateJobValues } from './src/screens/CreateJobScreen';
import { EditSkillsScreen } from './src/screens/EditSkillsScreen';
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import { JobDetailsScreen } from './src/screens/JobDetailsScreen';
import { JobsScreen } from './src/screens/JobsScreen';
import { LoginScreen, type LoginCredentials } from './src/screens/LoginScreen';
import { MyJobsScreen } from './src/screens/MyJobsScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RegisterFormValues, RegisterScreen } from './src/screens/RegisterScreen';
import { RegistrationScreen } from './src/screens/RegistrationScreen';
import { RoleSelectionScreen } from './src/screens/RoleSelectionScreen';

type UserRole = 'trabalhador' | 'contratante';
type Screen =
  | 'roleSelection'
  | 'login'
  | 'register'
  | 'forgotPassword'
  | 'registration'
  | 'jobs'
  | 'myJobs'
  | 'details'
  | 'chat'
  | 'profile'
  | 'changePhone'
  | 'editSkills'
  | 'notifications'
  | 'createJob';

type FlexibleCreateJobValues = CreateJobValues & {
  habilidade?: string;
  skill?: string;
  servico?: string;
  titulo?: string;
  title?: string;
  descricao?: string;
  description?: string;
  endereco?: Record<string, unknown>;
  address?: Record<string, unknown>;
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [role, setRole] = useState<UserRole>('trabalhador');
  const [userName, setUserName] = useState('');
  const [profession, setProfession] = useState('Profissional');
  const [skills, setSkills] = useState<string[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [detailsOrigin, setDetailsOrigin] = useState<'jobs' | 'myJobs'>('jobs');

  const getApiBaseUrl = () => {
    const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
    if (!apiUrl) {
      throw new Error('Configure EXPO_PUBLIC_API_URL no arquivo .env');
    }
    return apiUrl.replace(/\/+$/, '');
  };

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      const baseUrl = getApiBaseUrl();
      const cpfLimpo = credentials.email.replace(/\D/g, '');

      const response = await fetch(`${baseUrl}/usuario/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cpf: cpfLimpo,
          senha: credentials.password,
        }),
      });

      if (!response.ok) {
        Alert.alert('Erro', 'Credenciais inválidas.');
        return;
      }

      const data = await response.json();

      if (data?.token) {
        await AsyncStorage.setItem('token', data.token);
      }
      if (data?.usuario?.nome) {
        setUserName(data.usuario.nome);
      }

      setScreen('roleSelection');
    } catch (error) {
      console.error('Erro de rede ao tentar fazer login:', error);
      Alert.alert('Erro de Rede', 'Não foi possível ligar ao servidor backend.');
    }
  };

  const handleRegister = async ({ fullName, cpf, phone, password }: RegisterFormValues) => {
    try {
      const baseUrl = getApiBaseUrl();
      const cpfLimpo = cpf.replace(/\D/g, '');
      const telefoneLimpo = phone.replace(/\D/g, '');

      const response = await fetch(`${baseUrl}/usuario/cadastro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nome: fullName,
          telefone: telefoneLimpo,
          cpf: cpfLimpo,
          senha: password,
        }),
      });

      if (!response.ok) {
        const erroTexto = await response.text();
        Alert.alert('Erro no cadastro', erroTexto || 'Não foi possível concluir o cadastro.');
        return;
      }

      // Faz login automático após cadastrar para obter e guardar o token JWT
      const loginResponse = await fetch(`${baseUrl}/usuario/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cpf: cpfLimpo,
          senha: password,
        }),
      });

      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        if (loginData?.token) {
          await AsyncStorage.setItem('token', loginData.token);
        }
      }

      setUserName(fullName);
      setRole('trabalhador');
      setScreen('registration');
    } catch (error) {
      console.error('Erro de rede ao tentar cadastrar:', error);
      Alert.alert('Erro de Rede', 'Não foi possível ligar ao servidor backend.');
    }
  };

  const handlePublishJob = async (values: CreateJobValues) => {
    try {
      const baseUrl = getApiBaseUrl();
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        Alert.alert('Sessão expirada', 'Faça login novamente para publicar uma vaga.');
        setScreen('login');
        return;
      }

      const data = values as FlexibleCreateJobValues;
      const habilidade = String(data.habilidade ?? data.skill ?? data.servico ?? '').trim();
      const titulo = String(data.titulo ?? data.title ?? '').trim();
      const descricao = String(data.descricao ?? data.description ?? '').trim();
      const endereco = data.endereco ?? data.address ?? {};

      const response = await fetch(`${baseUrl}/vaga`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          habilidade,
          titulo,
          descricao,
          endereco,
        }),
      });

      if (!response.ok) {
        const erroTexto = await response.text();
        Alert.alert(
          'Erro ao publicar',
          erroTexto || `Falha ao publicar a vaga (HTTP ${response.status}).`,
        );
        return;
      }

      setScreen('jobs');
      Alert.alert('Sucesso', 'Vaga publicada com sucesso!');
    } catch (error) {
      console.error('Erro ao publicar vaga:', error);
      Alert.alert('Erro de Rede', 'Não foi possível conectar ao servidor para publicar a vaga.');
    }
  };

  const handleSelectJob = (job: Job, origin: 'jobs' | 'myJobs') => {
    setSelectedJob(job);
    setDetailsOrigin(origin);
    setScreen('details');
  };

  const handleOpenChat = (job: Job) => {
    setSelectedJob(job);
    setDetailsOrigin('myJobs');
    setScreen('chat');
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="dark" />
        {screen === 'roleSelection' && (
          <RoleSelectionScreen
            onSelectRole={(selectedRole) => {
              setRole(selectedRole);
              setScreen('registration');
            }}
          />
        )}
        {screen === 'login' && (
          <LoginScreen
            onContinue={handleLogin}
            onForgotPassword={() => setScreen('forgotPassword')}
            onRegister={() => setScreen('register')}
          />
        )}
        {screen === 'forgotPassword' && (
          <ForgotPasswordScreen
            onSendInstructions={() => {
              Alert.alert(
                'Recuperação indisponível',
                'O envio das instruções ainda não está conectado a um serviço de autenticação.',
              );
            }}
            onLogin={() => setScreen('login')}
          />
        )}
        {screen === 'register' && (
          <RegisterScreen
            onRegister={handleRegister}
            onLogin={() => setScreen('login')}
          />
        )}
        {screen === 'registration' && (
          <RegistrationScreen
            role={role}
            onBack={() => setScreen('roleSelection')}
            onContinue={(selectedServices) => {
              setUserName((currentName) =>
                currentName || (role === 'trabalhador' ? 'profissional' : 'cliente'),
              );
              if (role === 'trabalhador') {
                setSkills(selectedServices);
                setProfession(selectedServices.join(', '));
              }
              setScreen('jobs');
            }}
          />
        )}
        {screen === 'jobs' && (
          <JobsScreen
            role={role}
            userName={userName}
            onSelectJob={(job) => handleSelectJob(job, 'jobs')}
            onOpenMyJobs={() => setScreen('myJobs')}
            onOpenProfile={() => setScreen('profile')}
            onCreateJob={() => setScreen('createJob')}
          />
        )}
        {screen === 'myJobs' && (
          <MyJobsScreen
            onSelectJob={(job: Job) => handleSelectJob(job, 'myJobs')}
            onOpenChat={handleOpenChat}
            onOpenJobs={() => setScreen('jobs')}
            onOpenProfile={() => setScreen('profile')}
          />
        )}
        {screen === 'details' && selectedJob && (
          <JobDetailsScreen
            job={selectedJob}
            onBack={() => setScreen(detailsOrigin)}
            onOpenMyJobs={() => setScreen('myJobs')}
            onOpenProfile={() => setScreen('profile')}
            onOpenChat={() => setScreen('chat')}
            activeNavigation={detailsOrigin}
          />
        )}
        {screen === 'chat' && selectedJob && (
          <ChatScreen
            job={selectedJob}
            onBackToDetails={() => setScreen('details')}
            onBackToJobs={() => setScreen('jobs')}
            onOpenMyJobs={() => setScreen('myJobs')}
            onOpenProfile={() => setScreen('profile')}
          />
        )}
        {screen === 'profile' && (
          <ProfileScreen
            role={role}
            profession={profession}
            onOpenJobs={() => setScreen('jobs')}
            onOpenMyJobs={() => setScreen('myJobs')}
            onSignOut={() => setScreen('login')}
            onChangePhone={() => setScreen('changePhone')}
            onEditSkills={() => setScreen('editSkills')}
            onOpenNotifications={() => setScreen('notifications')}
          />
        )}
        {screen === 'changePhone' && (
          <ChangePhoneScreen
            onSave={(_values: ChangePhoneValues) => {
              Alert.alert(
                'Alteração indisponível',
                'A atualização do telefone ainda não está conectada a um serviço de conta.',
              );
            }}
            onCancel={() => setScreen('profile')}
          />
        )}
        {screen === 'editSkills' && (
          <EditSkillsScreen
            skills={skills}
            onSave={(updatedSkills) => {
              setSkills(updatedSkills);
              setProfession(updatedSkills.join(', '));
              setScreen('profile');
            }}
            onCancel={() => setScreen('profile')}
          />
        )}
        {screen === 'notifications' && (
          <NotificationsScreen onBack={() => setScreen('profile')} />
        )}
        {screen === 'createJob' && (
          <CreateJobScreen
            onPublish={handlePublishJob}
            onCancel={() => setScreen('jobs')}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: '#FFF9F3',
  },
});