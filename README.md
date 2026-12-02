# BicoJá Mobile

Aplicação móvel desenvolvida em **React Native (Expo)** para a plataforma **BicoJá**, conectando profissionais a oportunidades de prestação de serviços de forma rápida e intuitiva.

---

## 🚀 Tecnologias Utilizadas

- **React Native** com **Expo**
- **TypeScript**
- **Fetch API** para consumo de serviços HTTP
- **AsyncStorage** para armazenar o token de autenticação (JWT)
- **Expo Linear Gradient** e **React Native Safe Area Context** para a interface

---

## ⚙️ Configuração e Execução

### Pré-requisitos

- Node.js instalado na máquina.
- Aplicativo **Expo Go** instalado no seu celular (ou um emulador configurado).
- O back-end (**bicoja-backend**) rodando localmente ou em um servidor acessível.

### 1. Configuração do Ambiente (.env)

Crie um arquivo chamado `.env` na raiz do projeto mobile (`bicoja-mobile`) para definir o endereço de ligação ao back-end:

```env
EXPO_PUBLIC_API_URL=http://localhost:8080
```

> **Atenção:** o `localhost` só funciona em emulador. Para testar no celular com o Expo Go, use o IP da sua máquina na rede (ex.: `http://192.168.0.10:8080`) ou uma URL pública (como a gerada pelo ngrok).

### 2. Instalação das dependências

```bash
npm install
```

### 3. Execução

```bash
npm start
```

Depois, escaneie o QR Code com o Expo Go no celular. Também é possível usar `npm run android`, `npm run ios` ou `npm run web`.
