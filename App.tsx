import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import type { Job } from './src/types';

import {
  setAuthToken,
  clearAuthToken,
  cadastrarUsuario,
  criarVaga,
  listarHabilidades,
  atualizarHabilidadesProfissional,
  criarPerfilProfissional,
  verificarPerfilProfissional,
  alterarTelefone,
  alterarSenha,
  buscarAvaliacaoProfissional,
  type VagaRequestDTO,
} from './src/services/api';

import {
  ChangePhoneScreen,
  type ChangePhoneValues,
} from './src/screens/ChangePhoneScreen';

import {
  ChangePasswordScreen,
  type ChangePasswordValues,
} from './src/screens/ChangePasswordScreen';

import { ChatScreen } from './src/screens/ChatScreen';

import {
  CreateJobScreen,
  type CreateJobValues,
} from './src/screens/CreateJobScreen';

import { EditSkillsScreen } from './src/screens/EditSkillsScreen';
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import { JobApplicationsScreen } from './src/screens/JobApplicationsScreen';
import { JobDetailsScreen } from './src/screens/JobDetailsScreen';
import { JobsScreen } from './src/screens/JobsScreen';

import {
  LoginScreen,
  type LoginCredentials,
} from './src/screens/LoginScreen';

import { MyJobsScreen } from './src/screens/MyJobsScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';

import {
  RegisterFormValues,
  RegisterScreen,
} from './src/screens/RegisterScreen';

import { RegistrationScreen } from './src/screens/RegistrationScreen';
import { RoleSelectionScreen } from './src/screens/RoleSelectionScreen';

// =====================================================
// TIPOS
// =====================================================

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
  | 'jobApplications'
  | 'chat'
  | 'profile'
  | 'changePhone'
  | 'changePassword'
  | 'editSkills'
  | 'notifications'
  | 'createJob';

type Usuario = {
  id_usuario: number;
  nome: string;
  telefone: string;
  cpf: string;
};

type LoginResponse = {
  token: string;
  tipo: string;
  usuario: Usuario;
};

// =====================================================
// APLICATIVO
// =====================================================

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');

  const [role, setRole] = useState<UserRole>('trabalhador');

  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState<number | null>(null);

  const [userPhone, setUserPhone] = useState('');
  const [userCpf, setUserCpf] = useState('');

  const [token, setToken] = useState<string | null>(null);

  const [profession, setProfession] = useState('Profissional');
  const [skills, setSkills] = useState<string[]>([]);

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const [avaliacao, setAvaliacao] = useState<number | null>(null);

  const [detailsOrigin, setDetailsOrigin] = useState<
    'jobs' | 'myJobs'
  >('jobs');

  // =====================================================
  // BUSCAR AVALIAÇÃO DO PROFISSIONAL
  // =====================================================

  useEffect(() => {
    if (screen !== 'profile') {
      return;
    }

    if (role !== 'trabalhador') {
      setAvaliacao(null);
      return;
    }

    let ativo = true;

    buscarAvaliacaoProfissional()
      .then((resposta) => {
        if (ativo) {
          setAvaliacao(resposta.avaliacao);
        }
      })
      .catch((error) => {
        console.error(
          'Erro ao buscar avaliação profissional:',
          error,
        );

        if (ativo) {
          setAvaliacao(null);
        }
      });

    return () => {
      ativo = false;
    };
  }, [screen, role]);

  // =====================================================
  // LOGIN
  // =====================================================

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

      if (!apiUrl) {
        Alert.alert(
          'Configuração necessária',
          'Configure EXPO_PUBLIC_API_URL no arquivo .env.',
        );
        return;
      }

      const response = await fetch(
        `${apiUrl.replace(/\/+$/, '')}/usuario/login`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            cpf: credentials.cpf.replace(/\D/g, ''),
            senha: credentials.password,
          }),
        },
      );

      const texto = await response.text();
      const data = texto ? JSON.parse(texto) : {};

      if (!response.ok) {
        Alert.alert(
          'Falha no login',
          data.message ||
            data.mensagem ||
            'CPF ou senha incorretos.',
        );

        return;
      }

      const loginData = data as LoginResponse;

      if (!loginData.token || !loginData.usuario) {
        throw new Error('Resposta de login inválida.');
      }

      setAuthToken(loginData.token);

      setToken(loginData.token);

      setUserId(loginData.usuario.id_usuario);
      setUserName(loginData.usuario.nome);
      setUserPhone(loginData.usuario.telefone);
      setUserCpf(loginData.usuario.cpf);

      console.log('Login realizado com sucesso!');
      console.log('Usuário:', loginData.usuario);

      setScreen('roleSelection');

    } catch (error) {
      console.error('Erro ao realizar login:', error);

      Alert.alert(
        'Erro de conexão',
        error instanceof Error
          ? error.message
          : 'Não foi possível conectar ao servidor.',
      );
    }
  };

  // =====================================================
  // SELEÇÃO DE PERFIL
  // =====================================================

  const handleSelectRole = async (selectedRole: UserRole) => {
    setRole(selectedRole);

    if (selectedRole === 'contratante') {
      setScreen('jobs');
      return;
    }

    try {
      const possuiPerfil = await verificarPerfilProfissional();

      if (possuiPerfil) {
        setScreen('jobs');
      } else {
        setScreen('registration');
      }

    } catch (error) {
      console.error('Erro ao verificar perfil profissional:', error);

      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível verificar seu perfil profissional.',
      );
    }
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleSignOut = () => {
    clearAuthToken();
    setToken(null);

    setUserId(null);
    setUserName('');
    setUserPhone('');
    setUserCpf('');

    setSkills([]);
    setProfession('Profissional');

    setRole('trabalhador');

    setSelectedJob(null);
    setAvaliacao(null);

    setScreen('login');
  };

  // =====================================================
  // CADASTRO DE USUÁRIO
  // =====================================================

  const handleRegister = async (values: RegisterFormValues) => {
    try {
      const resposta = await cadastrarUsuario({
        nome: values.fullName.trim(),
        cpf: values.cpf.replace(/\D/g, ''),
        telefone: values.phone.replace(/\D/g, ''),
        senha: values.password,
      });

      console.log('Usuário cadastrado:', resposta);

      setUserName(resposta.nome);

      Alert.alert(
        'Cadastro realizado!',
        'Sua conta foi criada com sucesso. Agora faça login para acessar o BicoJá.',
        [
          {
            text: 'Continuar',
            onPress: () => setScreen('login'),
          },
        ],
      );

    } catch (error) {
      console.error('Erro ao cadastrar usuário:', error);

      Alert.alert(
        'Erro no cadastro',
        error instanceof Error
          ? error.message
          : 'Não foi possível cadastrar o usuário.',
      );
    }
  };

  // =====================================================
  // CADASTRO DO PERFIL PROFISSIONAL
  // =====================================================

  const handleCreateProfessionalProfile = async (
    selectedServices: string[],
    habilidadesIds: number[],
  ) => {
    try {
      if (habilidadesIds.length === 0) {
        Alert.alert(
          'Atenção',
          'Selecione pelo menos uma habilidade.',
        );
        return;
      }

      await criarPerfilProfissional({
        habilidadesIds,
      });

      setSkills(selectedServices);
      setProfession(selectedServices.join(', '));

      Alert.alert(
        'Perfil criado!',
        'Seu perfil profissional foi cadastrado com sucesso.',
        [
          {
            text: 'Continuar',
            onPress: () => setScreen('jobs'),
          },
        ],
      );

    } catch (error) {
      console.error('Erro ao criar perfil profissional:', error);

      Alert.alert(
        'Erro ao criar perfil',
        error instanceof Error
          ? error.message
          : 'Não foi possível criar seu perfil profissional.',
      );
    }
  };

  // =====================================================
  // NAVEGAÇÃO DE VAGAS
  // =====================================================

  const handleSelectJob = (
    job: Job,
    origin: 'jobs' | 'myJobs',
  ) => {
    setSelectedJob(job);
    setDetailsOrigin(origin);

    setScreen('details');
  };

  const handleOpenChat = (job: Job) => {
    setSelectedJob(job);
    setDetailsOrigin('myJobs');

    setScreen('chat');
  };

  // =====================================================
  // CRIAÇÃO DE VAGA
  // =====================================================

  const handleCreateJob = async (values: CreateJobValues) => {
    try {
      const dados: VagaRequestDTO = {
        habilidade: values.category,
        titulo: values.title,
        descricao: values.description,
        endereco: {
          cep: values.endereco.cep,
          logradouro: values.endereco.logradouro,
          numero: values.endereco.numero,
          complemento: values.endereco.complemento,
          bairro: values.endereco.bairro,
          cidade: values.endereco.cidade,
          uf: values.endereco.uf,
        },
      };

      await criarVaga(dados);

      Alert.alert(
        'Vaga publicada!',
        'Sua vaga foi publicada com sucesso.',
        [
          {
            text: 'OK',
            onPress: () => setScreen('myJobs'),
          },
        ],
      );

    } catch (error) {
      console.error('Erro ao publicar vaga:', error);

      Alert.alert(
        'Erro ao publicar',
        error instanceof Error
          ? error.message
          : 'Não foi possível publicar sua vaga.',
      );
    }
  };

  // =====================================================
  // ATUALIZAÇÃO DAS HABILIDADES
  // =====================================================

  const handleUpdateSkills = async (habilidadesIds: number[]) => {
    try {
      await atualizarHabilidadesProfissional(habilidadesIds);

      const todasHabilidades = await listarHabilidades();

      const habilidadesAtualizadas = todasHabilidades
        .filter((habilidade) =>
          habilidadesIds.includes(habilidade.id),
        )
        .map((habilidade) => habilidade.nome);

      setSkills(habilidadesAtualizadas);
      setProfession(habilidadesAtualizadas.join(', '));

      Alert.alert(
        'Sucesso!',
        'Suas habilidades foram atualizadas.',
        [
          {
            text: 'OK',
            onPress: () => setScreen('profile'),
          },
        ],
      );

    } catch (error) {
      console.error('Erro ao atualizar habilidades:', error);

      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar suas habilidades.',
      );
    }
  };

  // =====================================================
  // ALTERAÇÃO DE TELEFONE
  // =====================================================

  const handleChangePhone = async (values: ChangePhoneValues) => {
    try {
      const novoTelefone = values.newPhone.replace(/\D/g, '');

      await alterarTelefone(novoTelefone);

      setUserPhone(novoTelefone);

      Alert.alert(
        'Telefone atualizado!',
        'Seu telefone foi alterado com sucesso.',
        [
          {
            text: 'OK',
            onPress: () => setScreen('profile'),
          },
        ],
      );

    } catch (error) {
      console.error('Erro ao alterar telefone:', error);

      Alert.alert(
        'Erro ao alterar telefone',
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar seu telefone. Tente novamente.',
      );
    }
  };

  // =====================================================
  // ALTERAÇÃO DE SENHA
  // =====================================================

  const handleChangePassword = async (
    values: ChangePasswordValues,
  ) => {
    try {
      await alterarSenha({
        senhaAtual: values.currentPassword,
        novaSenha: values.newPassword,
      });

      Alert.alert(
        'Senha atualizada!',
        'Sua senha foi alterada com sucesso.',
        [
          {
            text: 'OK',
            onPress: () => setScreen('profile'),
          },
        ],
      );

    } catch (error) {
      console.error('Erro ao alterar senha:', error);

      Alert.alert(
        'Erro ao alterar senha',
        error instanceof Error
          ? error.message
          : 'Não foi possível alterar sua senha. Verifique sua senha atual e tente novamente.',
      );
    }
  };

  // =====================================================
  // RENDERIZAÇÃO
  // =====================================================

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="dark" />

        {/* SELEÇÃO DE PERFIL */}

        {screen === 'roleSelection' && (
          <RoleSelectionScreen
            onSelectRole={handleSelectRole}
          />
        )}

        {/* LOGIN */}

        {screen === 'login' && (
          <LoginScreen
            onContinue={handleLogin}
            onForgotPassword={() => setScreen('forgotPassword')}
            onRegister={() => setScreen('register')}
          />
        )}

        {/* RECUPERAÇÃO DE SENHA */}

        {screen === 'forgotPassword' && (
          <ForgotPasswordScreen
            onSendInstructions={() => {
              Alert.alert(
                'Recuperação indisponível',
                'O envio das instruções ainda não está conectado ao backend.',
              );
            }}
            onLogin={() => setScreen('login')}
          />
        )}

        {/* CADASTRO */}

        {screen === 'register' && (
          <RegisterScreen
            onRegister={handleRegister}
            onLogin={() => setScreen('login')}
          />
        )}

        {/* CADASTRO DE PERFIL */}

        {screen === 'registration' && (
          <RegistrationScreen
            role={role}
            onBack={() => setScreen('roleSelection')}
            onContinue={(selectedServices, habilidadesIds) => {
              if (role === 'trabalhador') {
                handleCreateProfessionalProfile(
                  selectedServices,
                  habilidadesIds,
                );
                return;
              }

              setScreen('jobs');
            }}
          />
        )}

        {/* LISTAGEM DE VAGAS */}

        {screen === 'jobs' && (
          <JobsScreen
            role={role}
            userId={userId}
            userName={userName}
            onSelectJob={(job) =>
              handleSelectJob(job, 'jobs')
            }
            onOpenMyJobs={() => setScreen('myJobs')}
            onOpenProfile={() => setScreen('profile')}
            onCreateJob={() => setScreen('createJob')}
          />
        )}

        {/* MINHAS VAGAS */}

        {screen === 'myJobs' && (
          <MyJobsScreen
            onSelectJob={(job: Job) =>
              handleSelectJob(job, 'myJobs')
            }
            onOpenChat={handleOpenChat}
            onOpenJobs={() => setScreen('jobs')}
            onOpenProfile={() => setScreen('profile')}
          />
        )}

        {/* DETALHES DA VAGA */}

        {screen === 'details' && selectedJob && (
          <JobDetailsScreen
            job={selectedJob}
            userId={userId}
            role={role}
            onBack={() => setScreen(detailsOrigin)}
            onOpenMyJobs={() => setScreen('myJobs')}
            onOpenProfile={() => setScreen('profile')}
            onOpenChat={() => setScreen('chat')}
            onViewApplications={() => setScreen('jobApplications')}
            activeNavigation={detailsOrigin}
          />
        )}

        {/* CANDIDATURAS DA VAGA */}

        {screen === 'jobApplications' && selectedJob && (
          <JobApplicationsScreen
            idVaga={Number(selectedJob.id)}
            tituloVaga={selectedJob.title}
            onBack={() => setScreen('details')}
            onOpenJobs={() => setScreen('jobs')}
            onOpenMyJobs={() => setScreen('myJobs')}
            onOpenProfile={() => setScreen('profile')}
          />
        )}

        {/* CHAT */}

        {screen === 'chat' && selectedJob && (
          <ChatScreen
            job={selectedJob}
            onBackToDetails={() => setScreen('details')}
            onBackToJobs={() => setScreen('jobs')}
            onOpenMyJobs={() => setScreen('myJobs')}
            onOpenProfile={() => setScreen('profile')}
          />
        )}

        {/* PERFIL */}

        {screen === 'profile' && (
          <ProfileScreen
            role={role}
            profession={profession}
            userName={userName}
            userPhone={userPhone}
            avaliacao={avaliacao}
            onChangeRole={() => {
              const novoPerfil =
                role === 'trabalhador'
                  ? 'contratante'
                  : 'trabalhador';

              handleSelectRole(novoPerfil);
            }}
            onOpenJobs={() => setScreen('jobs')}
            onOpenMyJobs={() => setScreen('myJobs')}
            onSignOut={handleSignOut}
            onChangePhone={() => setScreen('changePhone')}
            onChangePassword={() => setScreen('changePassword')}
            onEditSkills={() => setScreen('editSkills')}
            onOpenNotifications={() => setScreen('notifications')}
          />
        )}

        {/* ALTERAÇÃO DE TELEFONE */}

        {screen === 'changePhone' && (
          <ChangePhoneScreen
            onSave={handleChangePhone}
            onCancel={() => setScreen('profile')}
          />
        )}

        {/* ALTERAÇÃO DE SENHA */}

        {screen === 'changePassword' && (
          <ChangePasswordScreen
            onSave={handleChangePassword}
            onCancel={() => setScreen('profile')}
          />
        )}

        {/* EDIÇÃO DE HABILIDADES */}

        {screen === 'editSkills' && (
          <EditSkillsScreen
            skills={skills}
            onSave={handleUpdateSkills}
            onCancel={() => setScreen('profile')}
          />
        )}

        {/* NOTIFICAÇÕES */}

        {screen === 'notifications' && (
          <NotificationsScreen
            onBack={() => setScreen('profile')}
            role={role}
          />
        )}

        {/* CRIAÇÃO DE VAGA */}

        {screen === 'createJob' && (
          <CreateJobScreen
            onPublish={handleCreateJob}
            onCancel={() => setScreen('jobs')}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

// =====================================================
// ESTILOS
// =====================================================

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: '#FFF9F3',
  },
});