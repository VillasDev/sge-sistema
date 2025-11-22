/**
 * Módulo de Gerenciamento de Eventos
 */

const Eventos = {
  /**
   * Inicializa o módulo
   */
  init() {
    this.setupEventListeners();
    this.loadEventos();
  },

  /**
   * Configura os event listeners
   */
  setupEventListeners() {
    // Busca com debounce
    const buscaInput = document.getElementById('buscaEvento');
    if (buscaInput) {
      buscaInput.addEventListener('input', debounce(() => {
        this.loadEventos();
      }, 500));
    }

    // Filtro de status
    const filtroStatus = document.getElementById('filtroStatus');
    if (filtroStatus) {
      filtroStatus.addEventListener('change', () => {
        this.loadEventos();
      });
    }

    // Filtro de data
    const filtroData = document.getElementById('filtroDataInicio');
    if (filtroData) {
      filtroData.addEventListener('change', () => {
        this.loadEventos();
      });
    }

    // Submit do formulário
    const form = document.getElementById('eventoForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveEvento();
      });
    }
  },

  /**
   * Carrega lista de eventos
   */
  async loadEventos() {
    const tableContainer = document.getElementById('eventosTable');
    
    try {
      const params = {};
      
      const busca = document.getElementById('buscaEvento').value;
      if (busca) params.busca = busca;
      
      const status = document.getElementById('filtroStatus').value;
      if (status) params.status = status;
      
      const dataInicio = document.getElementById('filtroDataInicio').value;
      if (dataInicio) params.data_inicio = dataInicio;
      
      const eventos = await api.get('/eventos', params);
      
      if (eventos.length === 0) {
        tableContainer.innerHTML = this.renderEmptyState();
        return;
      }

      tableContainer.innerHTML = this.renderTable(eventos);
    } catch (error) {
      console.error('Erro ao carregar eventos:', error);
      tableContainer.innerHTML = this.renderError();
    }
  },

  /**
   * Renderiza a tabela de eventos
   */
  renderTable(eventos) {
    return `
      <table class="table">
        <thead>
          <tr>
            <th>Nome</th>
            <th>Data de Início</th>
            <th>Data de Fim</th>
            <th>Local</th>
            <th>Vagas</th>
            <th>Status</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${eventos.map(e => `
            <tr>
              <td>
                <strong>${e.nome}</strong>
                ${e.descricao ? `<br><small class="text-muted">${e.descricao.substring(0, 60)}${e.descricao.length > 60 ? '...' : ''}</small>` : ''}
              </td>
              <td>${formatDate(e.data_inicio)}</td>
              <td>${e.data_fim ? formatDate(e.data_fim) : '-'}</td>
              <td>${e.local || '-'}</td>
              <td>${e.vagas_total || '-'}</td>
              <td><span class="badge status-${e.status}">${this.formatStatus(e.status)}</span></td>
              <td>
                <div class="table-actions">
                  <button 
                    class="btn btn-sm btn-primary" 
                    onclick="Eventos.edit(${e.id})"
                    title="Editar">
                    <i class='bx bx-edit'></i>
                    Editar
                  </button>
                  <button 
                    class="btn btn-sm btn-danger" 
                    onclick="Eventos.delete(${e.id})"
                    title="Deletar">
                    <i class='bx bx-trash'></i>
                    Deletar
                  </button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  /**
   * Renderiza estado vazio
   */
  renderEmptyState() {
    return `
      <div class="empty-state">
        <i class='bx bx-calendar-x'></i>
        <p>Nenhum evento encontrado</p>
      </div>
    `;
  },

  /**
   * Renderiza erro
   */
  renderError() {
    return `
      <div class="alert alert-error">
        Erro ao carregar eventos. Tente novamente.
      </div>
    `;
  },

  /**
   * Abre modal para novo evento
   */
  openModal() {
    document.getElementById('eventoId').value = '';
    document.getElementById('eventoModalTitle').textContent = 'Novo Evento';
    document.getElementById('eventoForm').reset();
    
    // Define data/hora padrão como agora
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('eventoDataInicio').value = now.toISOString().slice(0, 16);
    
    document.getElementById('eventoModal').classList.add('active');
  },

  /**
   * Fecha modal
   */
  closeModal() {
    document.getElementById('eventoModal').classList.remove('active');
    document.getElementById('eventoForm').reset();
  },

  /**
   * Edita evento
   */
  async edit(id) {
    try {
      showLoading();
      const evento = await api.get(`/eventos/${id}`);
      
      document.getElementById('eventoId').value = evento.id;
      document.getElementById('eventoNome').value = evento.nome || '';
      document.getElementById('eventoDescricao').value = evento.descricao || '';
      
      // Formatar datas para datetime-local
      if (evento.data_inicio) {
        const dataInicio = new Date(evento.data_inicio);
        dataInicio.setMinutes(dataInicio.getMinutes() - dataInicio.getTimezoneOffset());
        document.getElementById('eventoDataInicio').value = dataInicio.toISOString().slice(0, 16);
      }
      
      if (evento.data_fim) {
        const dataFim = new Date(evento.data_fim);
        dataFim.setMinutes(dataFim.getMinutes() - dataFim.getTimezoneOffset());
        document.getElementById('eventoDataFim').value = dataFim.toISOString().slice(0, 16);
      }
      
      document.getElementById('eventoLocal').value = evento.local || '';
      document.getElementById('eventoVagas').value = evento.vagas_total || '';
      document.getElementById('eventoStatus').value = evento.status || 'planejado';
      
      document.getElementById('eventoModalTitle').textContent = 'Editar Evento';
      document.getElementById('eventoModal').classList.add('active');
      
      hideLoading();
    } catch (error) {
      hideLoading();
      Toast.error('Erro ao carregar dados do evento. Tente novamente.');
    }
  },

  /**
   * Salva evento (criar ou atualizar)
   */
  async saveEvento() {
    try {
      const id = document.getElementById('eventoId').value;
      
      const data = {
        nome: document.getElementById('eventoNome').value.trim(),
        descricao: document.getElementById('eventoDescricao').value.trim(),
        data_inicio: document.getElementById('eventoDataInicio').value,
        data_fim: document.getElementById('eventoDataFim').value,
        local: document.getElementById('eventoLocal').value.trim(),
        vagas_total: document.getElementById('eventoVagas').value,
        status: document.getElementById('eventoStatus').value
      };

      // Validação
      if (!data.nome) {
        alert('Nome do evento é obrigatório');
        return;
      }

      if (!data.data_inicio) {
        alert('Data de início é obrigatória');
        return;
      }

      // Validar se data fim é depois da data início
      if (data.data_fim && data.data_inicio > data.data_fim) {
        alert('Data de fim deve ser posterior à data de início');
        return;
      }

      showLoading();

      if (id) {
        // Atualizar
        await api.put(`/eventos/${id}`, data);
        alert('Evento atualizado com sucesso!');
      } else {
        // Criar
        await api.post('/eventos', data);
        alert('Evento criado com sucesso!');
      }

      this.closeModal();
      this.loadEventos();
      
      // Recarregar select de eventos na aba de escalas
      if (typeof Escalas !== 'undefined') {
        Escalas.loadEventosSelect();
      }
      
      hideLoading();
    } catch (error) {
      hideLoading();
      
      if (error instanceof APIError && error.isBadRequest()) {
        alert(error.message);
      } else {
        alert('Erro ao salvar evento: ' + error.message);
      }
    }
  },

  /**
   * Deleta evento
   */
  async delete(id) {
    if (!confirmAction('Deseja realmente deletar este evento? Esta ação irá remover todas as escalas associadas.')) {
      return;
    }

    try {
      showLoading();
      await api.delete(`/eventos/${id}`);
      alert('Evento deletado com sucesso!');
      this.loadEventos();
      
      // Recarregar select de eventos na aba de escalas
      if (typeof Escalas !== 'undefined') {
        Escalas.loadEventosSelect();
      }
      
      hideLoading();
    } catch (error) {
      hideLoading();
      alert('Erro ao deletar evento: ' + error.message);
    }
  },

  /**
   * Formata status para exibição
   */
  formatStatus(status) {
    const statusMap = {
      'planejado': 'Planejado',
      'confirmado': 'Confirmado',
      'em_andamento': 'Em Andamento',
      'concluido': 'Concluído',
      'cancelado': 'Cancelado'
    };
    return statusMap[status] || status;
  }
};

// Exportar para uso global
window.Eventos = Eventos;