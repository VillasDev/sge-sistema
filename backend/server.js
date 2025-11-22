// server.js - Backend API Seguro para Deploy
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// IMPORTANTE: JWT_SECRET deve estar no .env
if (!process.env.JWT_SECRET) {
  console.error('❌ ERRO CRÍTICO: JWT_SECRET não definido no .env');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET;

// Middlewares
app.use(cors({
  origin: process.env.FRONTEND_URL || '*', // Configurar no .env em produção
  credentials: true
}));
app.use(express.json());

// Configuração do pool de conexões MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Middleware de autenticação
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido' });
  }
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ========== ROTAS DE AUTENTICAÇÃO ==========

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    console.log('🔐 Tentativa de login:', username);
    
    if (!username || !password) {
      console.log('❌ Login falhou: campos vazios');
      return res.status(400).json({ error: 'Usuário e senha são obrigatórios' });
    }
    
    const [users] = await pool.query(
      'SELECT * FROM usuarios WHERE username = ?',
      [username]
    );
    
    if (users.length === 0) {
      console.log('❌ Login falhou: usuário não encontrado');
      return res.status(401).json({ error: 'Usuário ou senha inválidos' });
    }
    
    const user = users[0];
    console.log('✅ Usuário encontrado:', user.username);
    
    const validPassword = await bcrypt.compare(password, user.password_hash);
    
    if (!validPassword) {
      console.log('❌ Login falhou: senha incorreta');
      return res.status(401).json({ error: 'Usuário ou senha inválidos' });
    }
    
    console.log('✅ Autenticação bem-sucedida');
    
    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
      token,
      user: { id: user.id, username: user.username, nome: user.nome }
    });
  } catch (error) {
    console.error('❌ Erro ao fazer login:', error);
    res.status(500).json({ error: 'Erro ao fazer login: ' + error.message });
  }
});

// ========== ROTAS DE PESSOAS ==========

app.get('/api/pessoas', authMiddleware, async (req, res) => {
  try {
    const { busca } = req.query;
    
    let query = 'SELECT * FROM pessoas WHERE ativo = TRUE';
    let params = [];
    
    if (busca) {
      query += ' AND (nome LIKE ? OR email LIKE ? OR telefone LIKE ? OR cpf LIKE ? OR pix LIKE ?)';
      const searchTerm = `%${busca}%`;
      params = [searchTerm, searchTerm, searchTerm, searchTerm, searchTerm];
    }
    
    query += ' ORDER BY nome';
    
    const [pessoas] = await pool.query(query, params);
    console.log(`📋 Listando ${pessoas.length} pessoas`);
    res.json(pessoas);
  } catch (error) {
    console.error('❌ Erro ao buscar pessoas:', error.message);
    res.status(500).json({ error: 'Erro ao buscar pessoas' });
  }
});

app.get('/api/pessoas/:id', authMiddleware, async (req, res) => {
  try {
    const [pessoas] = await pool.query(
      'SELECT * FROM pessoas WHERE id = ?',
      [req.params.id]
    );
    
    if (pessoas.length === 0) {
      return res.status(404).json({ error: 'Pessoa não encontrada' });
    }
    
    res.json(pessoas[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pessoa' });
  }
});

app.get('/api/pessoas/:id/eventos', authMiddleware, async (req, res) => {
  try {
    const [eventos] = await pool.query(
      `SELECT 
        e.id as evento_id,
        e.nome as evento_nome,
        e.descricao,
        e.data_inicio,
        e.data_fim,
        e.local,
        e.status,
        es.funcao,
        es.confirmado,
        es.observacoes as observacoes_escala,
        es.criado_em as escalado_em
      FROM escalas es
      JOIN eventos e ON es.evento_id = e.id
      WHERE es.pessoa_id = ?
      ORDER BY e.data_inicio DESC`,
      [req.params.id]
    );
    
    console.log(`📋 Histórico de ${eventos.length} eventos para pessoa ID ${req.params.id}`);
    res.json(eventos);
  } catch (error) {
    console.error('❌ Erro ao buscar histórico:', error.message);
    res.status(500).json({ error: 'Erro ao buscar histórico de eventos' });
  }
});

app.post('/api/pessoas', authMiddleware, async (req, res) => {
  try {
    const { nome, email, telefone, cpf, pix, endereco, data_nascimento, observacoes } = req.body;
    
    console.log('📝 Cadastrando pessoa:', { nome, email, telefone, cpf, pix });
    
    if (!nome) {
      console.log('❌ Erro: Nome é obrigatório');
      return res.status(400).json({ error: 'Nome é obrigatório' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO pessoas (nome, email, telefone, cpf, pix, endereco, data_nascimento, observacoes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nome, email || null, telefone || null, cpf || null, pix || null, endereco || null, data_nascimento || null, observacoes || null]
    );
    
    console.log('✅ Pessoa criada com ID:', result.insertId);
    res.status(201).json({ id: result.insertId, message: 'Pessoa criada com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao criar pessoa:', error.message);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'CPF já cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao criar pessoa: ' + error.message });
  }
});

app.put('/api/pessoas/:id', authMiddleware, async (req, res) => {
  try {
    const { nome, email, telefone, cpf, pix, endereco, data_nascimento, observacoes } = req.body;
    
    console.log('📝 Atualizando pessoa ID:', req.params.id);
    
    await pool.query(
      'UPDATE pessoas SET nome = ?, email = ?, telefone = ?, cpf = ?, pix = ?, endereco = ?, data_nascimento = ?, observacoes = ? WHERE id = ?',
      [nome || null, email || null, telefone || null, cpf || null, pix || null, endereco || null, data_nascimento || null, observacoes || null, req.params.id]
    );
    
    console.log('✅ Pessoa atualizada com sucesso');
    res.json({ message: 'Pessoa atualizada com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao atualizar pessoa:', error.message);
    res.status(500).json({ error: 'Erro ao atualizar pessoa: ' + error.message });
  }
});

app.delete('/api/pessoas/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('UPDATE pessoas SET ativo = FALSE WHERE id = ?', [req.params.id]);
    res.json({ message: 'Pessoa desativada com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao desativar pessoa' });
  }
});

// ========== ROTAS DE EVENTOS ==========

app.get('/api/eventos', authMiddleware, async (req, res) => {
  try {
    const { busca, status, data_inicio, data_fim } = req.query;
    
    let query = 'SELECT * FROM eventos WHERE 1=1';
    let params = [];
    
    if (busca) {
      query += ' AND (nome LIKE ? OR descricao LIKE ? OR local LIKE ?)';
      const searchTerm = `%${busca}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    if (data_inicio) {
      query += ' AND data_inicio >= ?';
      params.push(data_inicio);
    }
    
    if (data_fim) {
      query += ' AND data_inicio <= ?';
      params.push(data_fim);
    }
    
    query += ' ORDER BY data_inicio DESC';
    
    const [eventos] = await pool.query(query, params);
    console.log(`📅 Listando ${eventos.length} eventos`);
    res.json(eventos);
  } catch (error) {
    console.error('❌ Erro ao buscar eventos:', error.message);
    res.status(500).json({ error: 'Erro ao buscar eventos' });
  }
});

app.get('/api/eventos/:id', authMiddleware, async (req, res) => {
  try {
    const [eventos] = await pool.query(
      'SELECT * FROM eventos WHERE id = ?',
      [req.params.id]
    );
    
    if (eventos.length === 0) {
      return res.status(404).json({ error: 'Evento não encontrado' });
    }
    
    res.json(eventos[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar evento' });
  }
});

app.post('/api/eventos', authMiddleware, async (req, res) => {
  try {
    const { nome, descricao, data_inicio, data_fim, local, vagas_total, status } = req.body;
    
    console.log('📅 Cadastrando evento:', { nome, data_inicio, local, status });
    
    if (!nome) {
      return res.status(400).json({ error: 'Nome do evento é obrigatório' });
    }
    
    if (!data_inicio) {
      return res.status(400).json({ error: 'Data de início é obrigatória' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO eventos (nome, descricao, data_inicio, data_fim, local, vagas_total, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [nome, descricao || null, data_inicio, data_fim || null, local || null, vagas_total || null, status || 'planejado']
    );
    
    console.log('✅ Evento criado com ID:', result.insertId);
    res.status(201).json({ id: result.insertId, message: 'Evento criado com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao criar evento:', error.message);
    res.status(500).json({ error: 'Erro ao criar evento: ' + error.message });
  }
});

app.put('/api/eventos/:id', authMiddleware, async (req, res) => {
  try {
    const { nome, descricao, data_inicio, data_fim, local, vagas_total, status } = req.body;
    
    await pool.query(
      'UPDATE eventos SET nome = ?, descricao = ?, data_inicio = ?, data_fim = ?, local = ?, vagas_total = ?, status = ? WHERE id = ?',
      [nome, descricao || null, data_inicio, data_fim || null, local || null, vagas_total || null, status || 'planejado', req.params.id]
    );
    
    res.json({ message: 'Evento atualizado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar evento' });
  }
});

app.delete('/api/eventos/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM eventos WHERE id = ?', [req.params.id]);
    res.json({ message: 'Evento deletado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar evento' });
  }
});

// ========== ROTAS DE ESCALAS ==========

app.get('/api/eventos/:id/escalas', authMiddleware, async (req, res) => {
  try {
    const [escalas] = await pool.query(
      `SELECT e.*, p.nome as pessoa_nome, p.telefone, p.email 
       FROM escalas e 
       JOIN pessoas p ON e.pessoa_id = p.id 
       WHERE e.evento_id = ?`,
      [req.params.id]
    );
    res.json(escalas);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar escalas' });
  }
});

app.post('/api/escalas', authMiddleware, async (req, res) => {
  try {
    const { pessoa_id, evento_id, funcao, observacoes } = req.body;
    
    console.log('✅ Escalando pessoa:', { pessoa_id, evento_id, funcao });
    
    if (!pessoa_id || !evento_id) {
      return res.status(400).json({ error: 'Pessoa e evento são obrigatórios' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO escalas (pessoa_id, evento_id, funcao, observacoes) VALUES (?, ?, ?, ?)',
      [pessoa_id, evento_id, funcao || null, observacoes || null]
    );
    
    console.log('✅ Escala criada com ID:', result.insertId);
    res.status(201).json({ id: result.insertId, message: 'Pessoa escalada com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao escalar pessoa:', error.message);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Pessoa já escalada para este evento' });
    }
    res.status(500).json({ error: 'Erro ao escalar pessoa: ' + error.message });
  }
});

app.patch('/api/escalas/:id/confirmar', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'UPDATE escalas SET confirmado = TRUE WHERE id = ?',
      [req.params.id]
    );
    res.json({ message: 'Presença confirmada' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao confirmar presença' });
  }
});

app.delete('/api/escalas/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM escalas WHERE id = ?', [req.params.id]);
    res.json({ message: 'Pessoa removida da escala' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao remover da escala' });
  }
});

// Testar conexão com banco ao iniciar
pool.query('SELECT 1')
  .then(() => {
    console.log('✅ Conexão com MySQL estabelecida!');
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
    console.log(`🔗 API disponível em: http://localhost:${PORT}/api`);
    console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  })
  .catch(error => {
    console.error('❌ Erro ao conectar no MySQL:', error.message);
    process.exit(1);
  });

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`📡 Servidor iniciando na porta ${PORT}...`);
});