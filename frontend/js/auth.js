/**
 * Auth Module - Gerenciamento de autenticação
 */

const Auth = {
  /**
   * Chaves de armazenamento
   */
  STORAGE_KEYS: {
    TOKEN: 'token',
    USER: 'user'
  },

  /**
   * Faz login do usuário
   */
  async login(username, password) {
    try {
      const response = await api.post('/login', { username, password });
      
      // Salvar token e dados do usuário
      this.setToken(response.token);
      this.setUser(response.user);
      
      return response;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Faz logout do usuário
   */
  logout() {
    this.clearAuth();
    window.location.href = 'index.html';
  },

  /**
   * Verifica se usuário está autenticado
   */
  isAuthenticated() {
    return !!this.getToken();
  },

  /**
   * Obtém token
   */
  getToken() {
    return localStorage.getItem(this.STORAGE_KEYS.TOKEN);
  },

  /**
   * Define token
   */
  setToken(token) {
    localStorage.setItem(this.STORAGE_KEYS.TOKEN, token);
  },

  /**
   * Obtém dados do usuário
   */
  getUser() {
    const userStr = localStorage.getItem(this.STORAGE_KEYS.USER);
    return userStr ? JSON.parse(userStr) : null;
  },

  /**
   * Define dados do usuário
   */
  setUser(user) {
    localStorage.setItem(this.STORAGE_KEYS.USER, JSON.stringify(user));
  },

  /**
   * Limpa dados de autenticação
   */
  clearAuth() {
    localStorage.removeItem(this.STORAGE_KEYS.TOKEN);
    localStorage.removeItem(this.STORAGE_KEYS.USER);
  },

  /**
   * Redireciona para login se não autenticado
   */
  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'index.html';
      return false;
    }
    return true;
  },

  /**
   * Redireciona para dashboard se já autenticado
   */
  redirectIfAuthenticated() {
    if (this.isAuthenticated()) {
      window.location.href = 'dashboard.html';
      return true;
    }
    return false;
  }
};

/**
 * Inicialização da página de login
 */
if (document.getElementById('loginForm')) {
  // Redirecionar se já estiver autenticado
  Auth.redirectIfAuthenticated();

  const loginForm = document.getElementById('loginForm');
  const btnLogin = document.getElementById('btnLogin');
  const btnLoginText = document.getElementById('btnLoginText');
  const btnLoginLoading = document.getElementById('btnLoginLoading');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;

    // Validação básica
    if (!username || !password) {
      showAlert('loginAlert', 'Por favor, preencha todos os campos', 'error');
      return;
    }

    // Desabilitar botão e mostrar loading
    btnLogin.disabled = true;
    btnLogin.classList.add('loading');
    btnLoginText.style.opacity = '0';
    btnLoginLoading.classList.remove('hidden');

    try {
      await Auth.login(username, password);
      
      // Sucesso - redirecionar
      showAlert('loginAlert', 'Login realizado com sucesso! Redirecionando...', 'success');
      
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);

    } catch (error) {
      // Erro - mostrar mensagem
      let errorMessage = 'Erro ao fazer login';
      
      if (error instanceof APIError) {
        if (error.isAuthError()) {
          errorMessage = 'Usuário ou senha inválidos';
        } else if (error.isServerError()) {
          errorMessage = 'Erro no servidor. Tente novamente mais tarde';
        } else {
          errorMessage = error.message;
        }
      }

      showAlert('loginAlert', errorMessage, 'error');
      
      // Adicionar animação de shake
      const loginBox = document.querySelector('.login-box');
      loginBox.classList.add('shake');
      setTimeout(() => loginBox.classList.remove('shake'), 500);

      // Reabilitar botão
      btnLogin.disabled = false;
      btnLogin.classList.remove('loading');
      btnLoginText.style.opacity = '1';
      btnLoginLoading.classList.add('hidden');
      
      // Limpar senha
      document.getElementById('loginPassword').value = '';
      document.getElementById('loginPassword').focus();
    }
  });

  // Limpar alerta ao digitar
  document.getElementById('loginUsername').addEventListener('input', () => {
    document.getElementById('loginAlert').innerHTML = '';
  });

  document.getElementById('loginPassword').addEventListener('input', () => {
    document.getElementById('loginAlert').innerHTML = '';
  });
}

// Exportar para uso global
window.Auth = Auth;