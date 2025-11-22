/**
 * Módulo de Gerenciamento de Escalas
 */

const Escalas = {
  /**
   * Inicializa o módulo
   */
  init() {
    this.setupEventListeners();
    this.loadEventosSelect();
  },

  /**
   * Configura os event listeners
   */
  setupEventListeners() {
    // Mudança de evento selecionado
    const eventoSelect = document.getElementById('eventoSelect');
    if (eventoSelect) {
      eventoSelect.addEventListener('change', () => {
        this.loadEscalas();
      });
    }

    // Submit do formulário
    const form = document.getElementById('escalaForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveEscala();
      });
    }
  },

  /**
   * Carrega select de eventos
   */
  async loadEventosSelect() {
    const select = document.getElementById('eventoSelect');
    
    try {
      const eventos = await api.get('/eventos');
      
      // Ordenar por data (mais recentes primeiro)
      eventos.sort((a, b) => new Date(b.data_inicio) - new Date(a.data_inicio));
      
      select.innerHTML = '<option value="">Selecione um evento...</option>' +
        eventos.map(e => {
          const dataFormatada = formatDate(e.data_inicio, false);
          return `<option value="${e.id}">${e.nome} - ${dataFormatada}</option>`;
        }).join('');
      
      // Limpar tabela ao recarregar eventos
      document.getElementById('escalasTable').innerHTML = '';
      document.getElementById('btnNovaEscala').disabled = true;
    } catch (error) {
      console.error('Erro ao carregar eventos:', error);
      select.innerHTML = '<option value="">Erro ao carregar eventos</option>';
    }
  },

  /**
   * Carrega escalas do evento selecionado
   */
  async loadEscalas() {
    const eventoId = document.getElementById('eventoSelect').value;
    const tableContainer = document.getElementById('escalasTable');
    const btnNovaEscala = document.getElementById('btnNovaEscala');
    
    // Habilitar/desabilitar botão
    btnNovaEscala.disabled = !eventoId;
    
    if (!eventoId) {
      tableContainer.innerHTML = '';
      return;
    }

    try {
      const escalas = await api.get(`/eventos/${eventoId}/escalas`);
      
      if (escalas.length === 0) {
        tableContainer.innerHTML = this.renderEmptyState();
        return;
      }

      tableContainer.innerHTML = this.renderTable(escalas);
    } catch (error) {
      console.error('Erro ao carregar escalas:', error);
      tableContainer.innerHTML = this.renderError();
    }
  },

  /**
   * Renderiza a tabela de escalas
   */
  renderTable(escalas) {
    return `
      <table class="table">
        <thead>
          <tr>
            <th>Pessoa</th>
            <th>Função</th>
            <th>Email</th>
            <th>Telefone</th>
            <th>Confirmado</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${escalas.map(e => `
            <tr>
              <td><strong>${e.pessoa_nome}</strong></td>
              <td>${e.funcao || '-'}</td>
              <td>${e.email || '-'}</td>
              <td>${formatPhone(e.telefone)}</td>
              <td>
                <span class="badge ${e.confirmado ? 'badge-success' : 'badge-warning'}">
                  ${e.confirmado ? 'Confirmado' : 'Pendente'}
                </span>
              </td>
              <td>
                <div class="table-actions">
                  ${!e.confirmado ? `
                    <button 
                      class="btn btn-sm btn-success" 
                      onclick="Escalas.confirmar(${e.id})"
                      title="Confirmar presença">
                      <i class='bx bx-check'></i>
                      Confirmar
                    </button>
                  ` : ''}
                  <button 
                    class="btn btn-sm btn-danger" 
                    onclick="Escalas.delete(${e.id})"
                    title="Remover da escala">
                    <i class='bx bx-trash'></i>
                    Remover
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
        <i class='bx bx-user-x'></i>
        <p>Nenhuma pessoa escalada ainda</p>
      </div>
    `;
  },

  /**
   * Renderiza erro
   */
  renderError() {
    return `
      <div class="alert alert-error">
        Erro ao carregar escalas. Tente novamente.
      </div>
    `;
  },

  /**
   * Abre modal para adicionar pessoa
   */
  async openModal() {
    const eventoId = document.getElementById('eventoSelect').value;
    
    if (!eventoId) {
      Toast.warning('Selecione um evento primeiro');
      return;
    }

    try {
      showLoading();
      
      // Carregar pessoas disponíveis
      await this.loadPessoasSelect();
      
      document.getElementById('escalaForm').reset();
      document.getElementById('escalaModal').classList.add('active');
      
      hideLoading();
    } catch (error) {
      hideLoading();
      Toast.error('Erro ao abrir modal. Tente novamente.');
    }
  },

  /**
   * Fecha modal
   */
  closeModal() {
    document.getElementById('escalaModal').classList.remove('active');
    document.getElementById('escalaForm').reset();
  },

  /**
   * Carrega select de pessoas
   */
  async loadPessoasSelect() {
    const select = document.getElementById('escalaPessoa');
    
    try {
      const pessoas = await api.get('/pessoas');
      
      // Ordenar por nome
      pessoas.sort((a, b) => a.nome.localeCompare(b.nome));
      
      select.innerHTML = '<option value="">Selecione uma pessoa...</option>' +
        pessoas.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    } catch (error) {
      console.error('Erro ao carregar pessoas:', error);
      select.innerHTML = '<option value="">Erro ao carregar pessoas</option>';
    }
  },

  /**
   * Salva escala
   */
  async saveEscala() {
    try {
      const eventoId = document.getElementById('eventoSelect').value;
      
      const data = {
        pessoa_id: document.getElementById('escalaPessoa').value,
        evento_id: eventoId,
        funcao: document.getElementById('escalaFuncao').value.trim(),
        observacoes: document.getElementById('escalaObservacoes').value.trim()
      };

      // Validação
      if (!data.pessoa_id) {
        alert('Selecione uma pessoa');
        return;
      }

      if (!data.evento_id) {
        alert('Selecione um evento');
        return;
      }

      showLoading();

      await api.post('/escalas', data);
      alert('Pessoa adicionada à escala com sucesso!');

      this.closeModal();
      this.loadEscalas();
      hideLoading();
    } catch (error) {
      hideLoading();
      
      if (error instanceof APIError && error.isBadRequest()) {
        if (error.message.includes('já escalada')) {
          alert('Esta pessoa já está escalada para este evento');
        } else {
          alert(error.message);
        }
      } else {
        alert('Erro ao adicionar à escala: ' + error.message);
      }
    }
  },

  /**
   * Confirma presença
   */
  async confirmar(id) {
    try {
      showLoading();
      await api.patch(`/escalas/${id}/confirmar`);
      alert('Presença confirmada com sucesso!');
      this.loadEscalas();
      hideLoading();
    } catch (error) {
      hideLoading();
      alert('Erro ao confirmar presença: ' + error.message);
    }
  },

  /**
   * Remove pessoa da escala
   */
  async delete(id) {
    if (!confirmAction('Deseja realmente remover esta pessoa da escala?')) {
      return;
    }

    try {
      showLoading();
      await api.delete(`/escalas/${id}`);
      alert('Pessoa removida da escala com sucesso!');
      this.loadEscalas();
      hideLoading();
    } catch (error) {
      hideLoading();
      alert('Erro ao remover da escala: ' + error.message);
    }
  }
};

// Exportar para uso global
window.Escalas = Escalas;