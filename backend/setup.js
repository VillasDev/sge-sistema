// setup.js - Script para configurar usuário admin e testar conexões
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function setup() {
    console.log('🔧 Iniciando configuração do sistema...\n');

    // 1. Testar conexão com o banco
    console.log('1️⃣ Testando conexão com MySQL...');
    let connection;
    
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || 'gui12251212',
            database: process.env.DB_NAME || 'sistema_escalas'
        });
        console.log('✅ Conexão com MySQL bem-sucedida!\n');
    } catch (error) {
        console.error('❌ Erro ao conectar no MySQL:');
        console.error(error.message);
        console.log('\n📋 Verifique:');
        console.log('- MySQL está rodando?');
        console.log('- Credenciais no .env estão corretas?');
        console.log('- Banco de dados "sistema_escalas" existe?');
        process.exit(1);
    }

    // 2. Verificar se a tabela usuarios existe
    console.log('2️⃣ Verificando tabela de usuários...');
    try {
        const [tables] = await connection.query(
            "SHOW TABLES LIKE 'usuarios'"
        );
        
        if (tables.length === 0) {
            console.log('❌ Tabela "usuarios" não existe!');
            console.log('Execute o script SQL primeiro para criar as tabelas.\n');
            await connection.end();
            process.exit(1);
        }
        console.log('✅ Tabela "usuarios" encontrada!\n');
    } catch (error) {
        console.error('❌ Erro ao verificar tabelas:', error.message);
        await connection.end();
        process.exit(1);
    }

    // 3. Gerar hash da senha
    console.log('3️⃣ Gerando hash seguro da senha...');
    const senha = 'admin123';
    const hash = await bcrypt.hash(senha, 10);
    console.log('✅ Hash gerado com sucesso!');
    console.log(`Hash: ${hash}\n`);

    // 4. Verificar se usuário admin existe
    console.log('4️⃣ Verificando usuário admin...');
    const [users] = await connection.query(
        'SELECT * FROM usuarios WHERE username = ?',
        ['admin']
    );

    if (users.length === 0) {
        // Criar usuário admin
        console.log('👤 Usuário admin não existe. Criando...');
        try {
            await connection.query(
                'INSERT INTO usuarios (username, password_hash, nome, email) VALUES (?, ?, ?, ?)',
                ['admin', hash, 'Administrador', 'admin@sistema.com']
            );
            console.log('✅ Usuário admin criado com sucesso!\n');
        } catch (error) {
            console.error('❌ Erro ao criar usuário:', error.message);
            await connection.end();
            process.exit(1);
        }
    } else {
        // Atualizar hash do usuário existente
        console.log('👤 Usuário admin já existe. Atualizando senha...');
        try {
            await connection.query(
                'UPDATE usuarios SET password_hash = ? WHERE username = ?',
                [hash, 'admin']
            );
            console.log('✅ Senha do admin atualizada com sucesso!\n');
        } catch (error) {
            console.error('❌ Erro ao atualizar senha:', error.message);
            await connection.end();
            process.exit(1);
        }
    }

    // 5. Testar autenticação
    console.log('5️⃣ Testando autenticação...');
    const [testUser] = await connection.query(
        'SELECT * FROM usuarios WHERE username = ?',
        ['admin']
    );

    if (testUser.length === 0) {
        console.log('❌ Erro: Usuário não encontrado após criação!');
        await connection.end();
        process.exit(1);
    }

    const validPassword = await bcrypt.compare(senha, testUser[0].password_hash);
    
    if (validPassword) {
        console.log('✅ Autenticação testada com sucesso!');
        console.log('\n🎉 Configuração concluída!\n');
        console.log('📋 Credenciais de login:');
        console.log('   Usuário: admin');
        console.log('   Senha: admin123');
        console.log('\n⚠️  IMPORTANTE: Altere a senha após o primeiro login!\n');
    } else {
        console.log('❌ Erro: Senha não valida após criação!');
        await connection.end();
        process.exit(1);
    }

    // 6. Mostrar informações das tabelas
    console.log('6️⃣ Verificando estrutura do banco...');
    const [pessoas] = await connection.query('SELECT COUNT(*) as count FROM pessoas');
    const [eventos] = await connection.query('SELECT COUNT(*) as count FROM eventos');
    const [escalas] = await connection.query('SELECT COUNT(*) as count FROM escalas');
    
    console.log(`   Pessoas cadastradas: ${pessoas[0].count}`);
    console.log(`   Eventos criados: ${eventos[0].count}`);
    console.log(`   Escalas: ${escalas[0].count}\n`);

    await connection.end();
    console.log('✅ Tudo pronto! Inicie o servidor com: npm start\n');
}

// Executar setup
setup().catch(error => {
    console.error('\n❌ Erro durante a configuração:');
    console.error(error);
    process.exit(1);
});