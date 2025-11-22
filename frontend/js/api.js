/**
 * API Handler - Gerenciador centralizado de chamadas à API
 */

const API_CONFIG = {
  baseURL: 'http://localhost:3000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
};

class APIClient {
  constructor(config) {
    this.baseURL = config.baseURL;
    this.timeout = config.timeout;
    this.headers = config.headers;
  }

  /**
   * Obtem o token de autenticação
   */
  getToken() {
    return localStorage.getItem('token');
  }

  /**
   * Define headers de autenticação
   */
  getAuthHeaders() {
    const token = this.getToken();
    return {
      ...this.headers,
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  /**
   * Método genérico para fazer requisições
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      ...options,
      headers: this.getAuthHeaders()
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        ...config,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok) {
        throw new APIError(
          data.error || 'Erro desconhecido',
          response.status,
          data
        );
      }

      return data;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new APIError('Tempo de requisição esgotado', 408);
      }
      
      if (error instanceof APIError) {
        throw error;
      }

      throw new APIError(
        'Erro ao conectar com o servidor',
        0,
        { originalError: error.message }
      );
    }
  }

  /**
   * GET request
   */
  async get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    
    return this.request(url, {
      method: 'GET'
    });
  }

  /**
   * POST request
   */
  async post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  /**
   * PUT request
   */
  async put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  /**
   * PATCH request
   */
  async patch(endpoint, data) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  /**
   * DELETE request
   */
  async delete(endpoint) {
    return this.request(endpoint, {
      method: 'DELETE'
    });
  }
}

/**
 * Classe de erro customizada para API
 */
class APIError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.data = data;
  }

  isAuthError() {
    return this.status === 401 || this.status === 403;
  }

  isNotFound() {
    return this.status === 404;
  }

  isBadRequest() {
    return this.status === 400;
  }

  isServerError() {
    return this.status >= 500;
  }
}

/**
 * Instância global do cliente API
 */
const api = new APIClient(API_CONFIG);

/**
 * Sistema de Notificações Toast
 */
const Toast = {
  container: null,

  /**
   * Inicializa o container de toasts
   */
  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  /**
   * Mostra uma notificação toast
   */
  show(message, type = 'info', title = null, duration = 5000) {
    this.init();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
      success: 'bx-check-circle',
      error: 'bx-error-circle',
      warning: 'bx-error',
      info: 'bx-info-circle'
    };

    const titles = {
      success: title || 'Sucesso!',
      error: title || 'Erro!',
      warning: title || 'Atenção!',
      info: title || 'Informação'
    };

    toast.innerHTML = `
      <i class='bx ${icons[type]} toast-icon'></i>
      <div class="toast-content">
        <p class="toast-title">${titles[type]}</p>
        <p class="toast-message">${message}</p>
      </div>
      <button class="toast-close" aria-label="Fechar">×</button>
      <div class="toast-progress"></div>
    `;

    this.container.appendChild(toast);

    // Fechar ao clicar no X
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => this.hide(toast));

    // Auto-fechar após duração
    if (duration > 0) {
      setTimeout(() => this.hide(toast), duration);
    }

    return toast;
  },

  /**
   * Esconde um toast específico
   */
  hide(toast) {
    toast.classList.add('toast-hiding');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  },

  /**
   * Limpa todos os toasts
   */
  clear() {
    if (this.container) {
      this.container.innerHTML = '';
    }
  },

  // Métodos de atalho
  success(message, title = null) {
    return this.show(message, 'success', title);
  },

  error(message, title = null) {
    return this.show(message, 'error', title);
  },

  warning(message, title = null) {
    return this.show(message, 'warning', title);
  },

  info(message, title = null) {
    return this.show(message, 'info', title);
  }
};

/**
 * Utilitário para mostrar alertas (DEPRECATED - use Toast)
 */
function showAlert(elementId, message, type = 'info') {
  const alertElement = document.getElementById(elementId);
  if (!alertElement) return;

  const alertHTML = `
    <div class="alert alert-${type} fade-in">
      ${message}
    </div>
  `;

  alertElement.innerHTML = alertHTML;

  // Remove alerta após 5 segundos
  setTimeout(() => {
    const alert = alertElement.querySelector('.alert');
    if (alert) {
      alert.style.opacity = '0';
      setTimeout(() => {
        alertElement.innerHTML = '';
      }, 300);
    }
  }, 5000);
}

/**
 * Utilitário para confirmar ações
 */
function confirmAction(message) {
  return confirm(message);
}

/**
 * Formata data para exibição
 */
function formatDate(dateString, includeTime = true) {
  if (!dateString) return '-';
  
  const date = new Date(dateString);
  const options = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(includeTime && {
      hour: '2-digit',
      minute: '2-digit'
    })
  };
  
  return date.toLocaleString('pt-BR', options);
}

/**
 * Formata telefone
 */
function formatPhone(phone) {
  if (!phone) return '-';
  
  const cleaned = phone.replace(/\D/g, '');
  const match = cleaned.match(/^(\d{2})(\d{4,5})(\d{4})$/);
  
  if (match) {
    return `(${match[1]}) ${match[2]}-${match[3]}`;
  }
  
  return phone;
}

/**
 * Formata CPF
 */
function formatCPF(cpf) {
  if (!cpf) return '-';
  
  const cleaned = cpf.replace(/\D/g, '');
  const match = cleaned.match(/^(\d{3})(\d{3})(\d{3})(\d{2})$/);
  
  if (match) {
    return `${match[1]}.${match[2]}.${match[3]}-${match[4]}`;
  }
  
  return cpf;
}

/**
 * Debounce function para busca
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Loading overlay
 */
function showLoading() {
  const loadingHTML = `
    <div class="loading-overlay" id="loadingOverlay">
      <div class="loading"></div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', loadingHTML);
}

function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) {
    overlay.remove();
  }
}

// Exportar para uso global
window.api = api;
window.APIError = APIError;
window.showAlert = showAlert;
window.confirmAction = confirmAction;
window.formatDate = formatDate;
window.formatPhone = formatPhone;
window.formatCPF = formatCPF;
window.debounce = debounce;
window.showLoading = showLoading;
window.hideLoading = hideLoading;