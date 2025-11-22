/**
 * Módulo de Gerenciamento de Pessoas
 */

const Pessoas = {
  /**
   * Inicializa o módulo
   */
  init() {
    this.setupEventListeners();
    this.loadPessoas();
  },

  /**
   * Configura os event listeners
   */
  setupEventListeners() {
    // Busca com debounce
    const buscaInput = document.getElementById('buscaPessoa');
    if (buscaInput) {
      buscaInput.addEventListener('input', debounce(() => {
        this.loadPessoas();
      }, 500));
    }

    // Submit do formulário
    const form = document.getElementById('pessoaForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.savePessoa();
      });
    }
  },

  /**
   * Carrega lista de pessoas
   */
  async loadPessoas() {
    const tableContainer = document.getElementById('pessoasTable');
    
    try {
      const busca = document.getElementById('buscaPessoa').value;
      const params = busca ? { busca } : {};
      
      const pessoas = await api.get('/pessoas', params);
      
      if (pessoas.length === 0) {
        tableContainer.innerHTML = this.renderEmptyState();
        return;
      }

      tableContainer.innerHTML = this.renderTable(pessoas);
    } catch (error) {
      console.error('Erro ao carregar pessoas:', error);
      tableContainer.innerHTML = this.renderError();
    }
  },

  /**
   * Renderiza a tabela de pessoas
   */
  renderTable(pessoas) {
    return `
      <table class="table">
        <thead>
          <tr>
            <th>Nome</th>
            <th>Email</th>
            <th>Telefone</th>
            <th>CPF</th>
            <th>Chave PIX</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${pessoas.map(p => `
            <tr>
              <td><strong>${p.nome}</strong></td>
              <td>${p.email || '-'}</td>
              <td>${formatPhone(p.telefone)}</td>
              <td>${formatCPF(p.cpf)}</td>
              <td>${p.pix || '-'}</td>
              <td>
                <div class="table-actions">
                  <button 
                    class="btn btn-sm btn-success" 
                    onclick="Pessoas.verHistorico(${p.id}, '${p.nome.replace(/'/g, "\\'")}')"
                    title="Ver histórico">
                    <i class='bx bx-history'></i>
                    Histórico
                  </button>
                  <button 
                    class="btn btn-sm btn-primary" 
                    onclick="Pessoas.edit(${p.id})"
                    title="Editar">
                    <i class='bx bx-edit'></i>
                    Editar
                  </button>
                  <button 
                    class="btn btn-sm btn-danger" 
                    onclick="Pessoas.delete(${p.id})"
                    title="Remover">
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
        <p>Nenhuma pessoa encontrada</p>
      </div>
    `;
  },

  /**
   * Renderiza erro
   */
  renderError() {
    return `
      <div class="alert alert-error">
        Erro ao carregar pessoas. Tente novamente.
      </div>
    `;
  },

  /**
   * Abre modal para nova pessoa
   */
  openModal() {
    document.getElementById('pessoaId').value = '';
    document.getElementById('pessoaModalTitle').textContent = 'Nova Pessoa';
    document.getElementById('pessoaForm').reset();
    document.getElementById('pessoaModal').classList.add('active');
  },

  /**
   * Fecha modal
   */
  closeModal() {
    document.getElementById('pessoaModal').classList.remove('active');
    document.getElementById('pessoaForm').reset();
  },

  /**
   * Edita pessoa
   */
  async edit(id) {
    try {
      showLoading();
      const pessoa = await api.get(`/pessoas/${id}`);
      
      document.getElementById('pessoaId').value = pessoa.id;
      document.getElementById('pessoaNome').value = pessoa.nome || '';
      document.getElementById('pessoaEmail').value = pessoa.email || '';
      document.getElementById('pessoaTelefone').value = pessoa.telefone || '';
      document.getElementById('pessoaCpf').value = pessoa.cpf || '';
      document.getElementById('pessoaPix').value = pessoa.pix || '';
      document.getElementById('pessoaDataNascimento').value = pessoa.data_nascimento || '';
      document.getElementById('pessoaEndereco').value = pessoa.endereco || '';
      document.getElementById('pessoaObservacoes').value = pessoa.observacoes || '';
      
      document.getElementById('pessoaModalTitle').textContent = 'Editar Pessoa';
      document.getElementById('pessoaModal').classList.add('active');
      
      hideLoading();
    } catch (error) {
      hideLoading();
      alert('Erro ao carregar dados da pessoa: ' + error.message);
    }
  },

  /**
   * Salva pessoa (criar ou atualizar)
   */
  async savePessoa() {
    try {
      const id = document.getElementById('pessoaId').value;
      
      const data = {
        nome: document.getElementById('pessoaNome').value.trim(),
        email: document.getElementById('pessoaEmail').value.trim(),
        telefone: document.getElementById('pessoaTelefone').value.trim(),
        cpf: document.getElementById('pessoaCpf').value.trim(),
        pix: document.getElementById('pessoaPix').value.trim(),
        data_nascimento: document.getElementById('pessoaDataNascimento').value,
        endereco: document.getElementById('pessoaEndereco').value.trim(),
        observacoes: document.getElementById('pessoaObservacoes').value.trim()
      };

      // Validação
      if (!data.nome) {
        Toast.warning('O campo nome é obrigatório');
        return;
      }

      showLoading();

      if (id) {
        // Atualizar
        await api.put(`/pessoas/${id}`, data);
        Toast.success('Pessoa atualizada com sucesso!');
      } else {
        // Criar
        await api.post('/pessoas', data);
        Toast.success('Pessoa cadastrada com sucesso!');
      }

      this.closeModal();
      this.loadPessoas();
      hideLoading();
    } catch (error) {
      hideLoading();
      
      if (error instanceof APIError && error.isBadRequest()) {
        Toast.error(error.message);
      } else {
        Toast.error('Erro ao salvar pessoa. Tente novamente.');
      }
    }
  },

  /**
   * Deleta pessoa
   */
  async delete(id) {
    if (!confirmAction('Deseja realmente remover esta pessoa?')) {
      return;
    }

    try {
      showLoading();
      await api.delete(`/pessoas/${id}`);
      alert('Pessoa removida com sucesso!');
      this.loadPessoas();
      hideLoading();
    } catch (error) {
      hideLoading();
      alert('Erro ao remover pessoa: ' + error.message);
    }
  },

  /**
   * Ver histórico de eventos de uma pessoa
   */
  async verHistorico(pessoaId, pessoaNome) {
    try {
      showLoading();
      const eventos = await api.get(`/pessoas/${pessoaId}/eventos`);
      
      document.getElementById('historicoTitulo').textContent = `Histórico de ${pessoaNome}`;
      
      const conteudo = document.getElementById('historicoConteudo');
      
      if (eventos.length === 0) {
        conteudo.innerHTML = `
          <div class="empty-state">
            <i class='bx bx-calendar-x'></i>
            <p>Esta pessoa ainda não participou de nenhum evento</p>
          </div>
        `;
      } else {
        conteudo.innerHTML = `
          <div class="mb-lg">
            <strong>Total de eventos:</strong> ${eventos.length}
          </div>
          <table class="table">
            <thead>
              <tr>
                <th>Evento</th>
                <th>Data</th>
                <th>Local</th>
                <th>Função</th>
                <th>Status</th>
                <th>Confirmado</th>
              </tr>
            </thead>
            <tbody>
              ${eventos.map(e => `
                <tr>
                  <td><strong>${e.evento_nome}</strong></td>
                  <td>${formatDate(e.data_inicio)}</td>
                  <td>${e.local || '-'}</td>
                  <td>${e.funcao || '-'}</td>
                  <td><span class="badge status-${e.status}">${this.formatStatus(e.status)}</span></td>
                  <td><span class="badge ${e.confirmado ? 'badge-success' : 'badge-warning'}">${e.confirmado ? 'Sim' : 'Não'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }
      
      document.getElementById('historicoModal').classList.add('active');
      hideLoading();
    } catch (error) {
      hideLoading();
      alert('Erro ao carregar histórico: ' + error.message);
    }
  },

  /**
   * Fecha modal de histórico
   */
  closeHistoricoModal() {
    document.getElementById('historicoModal').classList.remove('active');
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
window.Pessoas = Pessoas;