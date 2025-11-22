/**
 * Dashboard - Módulo principal de coordenação
 */

const Dashboard = {
  /**
   * Inicializa o dashboard
   */
  init() {
    // Verificar autenticação
    if (!Auth.requireAuth()) {
      return;
    }

    // Mostrar nome do usuário
    this.displayUserInfo();

    // Configurar navegação
    this.setupNavigation();

    // Inicializar módulos
    this.initializeModules();

    // Adicionar suporte para mobile menu
    this.setupMobileMenu();
  },

  /**
   * Exibe informações do usuário
   */
  displayUserInfo() {
    const user = Auth.getUser();
    if (user) {
      document.getElementById('userName').textContent = user.nome;
    }
  },

  /**
   * Configura navegação entre seções
   */
  setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        
        const section = item.getAttribute('data-section');
        this.showSection(section);
        
        // Fechar menu mobile se estiver aberto
        this.closeMobileMenu();
      });
    });

    // Navegação por hash na URL
    window.addEventListener('hashchange', () => {
      this.handleHashChange();
    });

    // Carregar seção inicial baseada na URL
    this.handleHashChange();
  },

  /**
   * Mostra seção específica
   */
  showSection(sectionName) {
    // Remover active de todas as seções
    document.querySelectorAll('.content-section').forEach(section => {
      section.classList.remove('active');
    });

    // Remover active de todos os nav items
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
    });

    // Adicionar active na seção selecionada
    const section = document.getElementById(`${sectionName}Section`);
    if (section) {
      section.classList.add('active');
    }

    // Adicionar active no nav item correspondente
    const navItem = document.querySelector(`[data-section="${sectionName}"]`);
    if (navItem) {
      navItem.classList.add('active');
    }

    // Atualizar hash na URL
    window.location.hash = sectionName;

    // Scroll para o topo
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /**
   * Lida com mudanças no hash da URL
   */
  handleHashChange() {
    const hash = window.location.hash.slice(1);
    const validSections = ['pessoas', 'eventos', 'escalas'];
    
    if (hash && validSections.includes(hash)) {
      this.showSection(hash);
    } else {
      // Default para pessoas
      this.showSection('pessoas');
    }
  },

  /**
   * Inicializa todos os módulos
   */
  initializeModules() {
    // Inicializar módulo de Pessoas
    if (typeof Pessoas !== 'undefined') {
      Pessoas.init();
    }

    // Inicializar módulo de Eventos
    if (typeof Eventos !== 'undefined') {
      Eventos.init();
    }

    // Inicializar módulo de Escalas
    if (typeof Escalas !== 'undefined') {
      Escalas.init();
    }
  },

  /**
   * Configura menu mobile
   */
  setupMobileMenu() {
    // Criar botão de toggle se não existir
    if (!document.querySelector('.menu-toggle')) {
      const headerLeft = document.querySelector('.header-left');
      const menuToggle = document.createElement('button');
      menuToggle.className = 'menu-toggle';
      menuToggle.innerHTML = '<i class="bx bx-menu"></i>';
      menuToggle.style.display = 'none';
      
      headerLeft.insertBefore(menuToggle, headerLeft.firstChild);
      
      // Event listener para o toggle
      menuToggle.addEventListener('click', () => {
        this.toggleMobileMenu();
      });
    }

    // Criar overlay se não existir
    if (!document.querySelector('.sidebar-overlay')) {
      const overlay = document.createElement('div');
      overlay.className = 'sidebar-overlay';
      document.body.appendChild(overlay);
      
      // Fechar ao clicar no overlay
      overlay.addEventListener('click', () => {
        this.closeMobileMenu();
      });
    }
  },

  /**
   * Toggle menu mobile
   */
  toggleMobileMenu() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    sidebar.classList.toggle('active');
    overlay.classList.toggle('active');
  },

  /**
   * Fecha menu mobile
   */
  closeMobileMenu() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    sidebar.classList.remove('active');
    overlay.classList.remove('active');
  },

  /**
   * Recarrega todas as listas
   */
  refreshAll() {
    if (typeof Pessoas !== 'undefined') {
      Pessoas.loadPessoas();
    }
    if (typeof Eventos !== 'undefined') {
      Eventos.loadEventos();
    }
    if (typeof Escalas !== 'undefined') {
      Escalas.loadEscalas();
    }
  }
};

// Inicializar quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    Dashboard.init();
  });
} else {
  Dashboard.init();
}

// Exportar para uso global
window.Dashboard = Dashboard;