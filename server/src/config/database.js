import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { hashPassword } from '../helpers/auth.js';
import { ensureUbsPublicCodes } from '../helpers/publicCode.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sslEnabled = String(process.env.DB_SSL || '').trim().toLowerCase() === 'true';
const sslCaPath = process.env.DB_SSL_CA
  ? path.isAbsolute(process.env.DB_SSL_CA)
    ? process.env.DB_SSL_CA
    : path.resolve(__dirname, '..', '..', process.env.DB_SSL_CA)
  : path.resolve(__dirname, '..', '..', 'certs', 'tidb-ca.pem');
const sslConfig = sslEnabled
  ? {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
      ...(fs.existsSync(sslCaPath) ? { ca: fs.readFileSync(sslCaPath) } : {}),
    }
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'guiaubs',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS !== undefined ? process.env.DB_PASS : '123',
  ssl: sslConfig,
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 5 * 60 * 1000,
  queueLimit: 0,
  charset: 'utf8mb4',
});

let schemaPromise = null;

export function ensureSchemaAndSeed() {
  if (!schemaPromise) {
    schemaPromise = runSchemaAndSeed().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

async function runSchemaAndSeed() {

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ubs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(120) NULL,
      bairro VARCHAR(130) NULL,
      endereco VARCHAR(255) NULL,
      telefone VARCHAR(30) NULL,
      horario_funcionamento VARCHAR(120) NULL,
      imagem_url LONGTEXT NULL,
      ativa TINYINT(1) NOT NULL DEFAULT 1,
      email VARCHAR(150) NULL UNIQUE,
      senha VARCHAR(255) NULL,
      \`nivel_permisão\` VARCHAR(30) NOT NULL DEFAULT 'ubs',
      responsavel VARCHAR(120) NULL,
      codigo_publico VARCHAR(64) NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // Garante que a coluna nivel_permisão, responsavel, campanhas.imagem_url e o tamanho de senha existam em bancos já criados
  await pool.query('ALTER TABLE ubs MODIFY COLUMN senha VARCHAR(255) NULL').catch(() => {});
  await pool.query('ALTER TABLE campanhas MODIFY COLUMN imagem_url LONGTEXT NULL').catch(() => {});
  const [cols] = await pool.query('SHOW COLUMNS FROM ubs');
  const hasNivelPermisao = cols.some((c) => c.Field.toLowerCase() === 'nivel_permisão');
  if (!hasNivelPermisao) {
    await pool
      .query("ALTER TABLE ubs ADD COLUMN `nivel_permisão` VARCHAR(30) NOT NULL DEFAULT 'ubs'")
      .catch((err) => {
        if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
      });
  }
  const hasResponsavel = cols.some((c) => c.Field.toLowerCase() === 'responsavel');
  if (!hasResponsavel) {
    await pool
      .query('ALTER TABLE ubs ADD COLUMN responsavel VARCHAR(120) NULL')
      .catch((err) => {
        if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
      });
  }

  const [atendCols] = await pool.query('SHOW COLUMNS FROM atendimentos_ubs');
  const hasStatusAtend = atendCols.some((c) => c.Field.toLowerCase() === 'status_atendimento');
  if (!hasStatusAtend) {
    await pool
      .query("ALTER TABLE atendimentos_ubs ADD COLUMN status_atendimento VARCHAR(150) NOT NULL DEFAULT 'Atendimento normal'")
      .catch((err) => {
        if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
      });
  }
  const hasAvisoFlag = atendCols.some((c) => c.Field.toLowerCase() === 'aviso_flag');
  if (!hasAvisoFlag) {
    await pool
      .query('ALTER TABLE atendimentos_ubs ADD COLUMN aviso_flag VARCHAR(120) NULL')
      .catch((err) => {
        if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
      });
  }
  const hasInfoAdic = atendCols.some((c) => c.Field.toLowerCase() === 'informacoes_adicionais');
  if (!hasInfoAdic) {
    await pool
      .query('ALTER TABLE atendimentos_ubs ADD COLUMN informacoes_adicionais TEXT NULL')
      .catch((err) => {
        if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
      });
  }
  const hasDataInicio = atendCols.some((c) => c.Field.toLowerCase() === 'data_inicio');
  if (!hasDataInicio) {
    await pool
      .query('ALTER TABLE atendimentos_ubs ADD COLUMN data_inicio DATE NULL')
      .catch((err) => {
        if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
      });
    const dateSourceCol = atendCols.some((c) => c.Field.toLowerCase() === 'criado_em')
      ? 'criado_em'
      : atendCols.some((c) => c.Field.toLowerCase() === 'atualizado_em')
        ? 'atualizado_em'
        : null;
    if (dateSourceCol) {
      await pool
        .query(
          `UPDATE atendimentos_ubs SET data_inicio = DATE(${dateSourceCol}) WHERE data_inicio IS NULL`
        )
        .catch(() => {});
    } else {
      await pool
        .query('UPDATE atendimentos_ubs SET data_inicio = CURDATE() WHERE data_inicio IS NULL')
        .catch(() => {});
    }
  }

  const [campCols] = await pool.query('SHOW COLUMNS FROM campanhas');
  const campAdds = [
    ['publico_alvo', 'VARCHAR(200) NULL'],
    ['horario_realizacao', 'VARCHAR(120) NULL'],
    ['servicos_ofertados', 'TEXT NULL'],
    ['atividades_disponiveis', 'TEXT NULL'],
    ['categoria_flag', "VARCHAR(80) NULL DEFAULT 'Campanha'"],
  ];
  for (const [col, def] of campAdds) {
    if (!campCols.some((c) => c.Field.toLowerCase() === col)) {
      await pool
        .query(`ALTER TABLE campanhas ADD COLUMN ${col} ${def}`)
        .catch((err) => {
          if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
        });
    }
  }

  const [medCols] = await pool.query('SHOW COLUMNS FROM medicamentos');
  const medAdds = [
    ['dosagem', 'VARCHAR(100) NULL'],
    ['disponibilidade_local', "VARCHAR(40) NOT NULL DEFAULT 'ubs'"],
    ['caf_url', 'VARCHAR(255) NULL'],
  ];
  for (const [col, def] of medAdds) {
    if (!medCols.some((c) => c.Field.toLowerCase() === col)) {
      await pool
        .query(`ALTER TABLE medicamentos ADD COLUMN ${col} ${def}`)
        .catch((err) => {
          if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
        });
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS especialidades (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL UNIQUE,
      descricao VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS atendimentos_ubs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ubs_id INT NOT NULL,
      especialidade_id INT NOT NULL,
      seg TINYINT(1) NOT NULL DEFAULT 0,
      ter TINYINT(1) NOT NULL DEFAULT 0,
      qua TINYINT(1) NOT NULL DEFAULT 0,
      qui TINYINT(1) NOT NULL DEFAULT 0,
      sex TINYINT(1) NOT NULL DEFAULT 0,
      sab TINYINT(1) NOT NULL DEFAULT 0,
      dom TINYINT(1) NOT NULL DEFAULT 0,
      status_atendimento VARCHAR(150) NOT NULL DEFAULT 'Atendimento normal',
      aviso_flag VARCHAR(120) NULL,
      informacoes_adicionais TEXT NULL,
      data_inicio DATE NULL,
      CONSTRAINT fk_atend_ubs FOREIGN KEY (ubs_id) REFERENCES ubs(id) ON DELETE CASCADE,
      CONSTRAINT fk_atend_esp FOREIGN KEY (especialidade_id) REFERENCES especialidades(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS medicamentos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ubs_id INT NOT NULL,
      nome_comercial VARCHAR(150) NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'Disponível',
      principio_ativo VARCHAR(120) NULL,
      dosagem VARCHAR(100) NULL,
      via_administracao VARCHAR(80) NULL,
      registro_anvisa VARCHAR(60) NULL,
      fabricante VARCHAR(120) NULL,
      lote_validade VARCHAR(100) NULL,
      disponibilidade_local VARCHAR(40) NOT NULL DEFAULT 'ubs',
      caf_url VARCHAR(255) NULL,
      CONSTRAINT fk_med_ubs FOREIGN KEY (ubs_id) REFERENCES ubs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS vacinas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ubs_id INT NOT NULL,
      nome VARCHAR(150) NOT NULL,
      disponivel TINYINT(1) NOT NULL DEFAULT 1,
      publico_alvo VARCHAR(150) NOT NULL DEFAULT 'Todas as idades',
      data_prevista VARCHAR(50) NULL DEFAULT 'A definir',
      CONSTRAINT fk_vac_ubs FOREIGN KEY (ubs_id) REFERENCES ubs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS campanhas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ubs_id INT NOT NULL,
      titulo VARCHAR(150) NOT NULL,
      descricao TEXT NULL,
      localizacao VARCHAR(150) NOT NULL,
      data_inicio VARCHAR(50) NULL,
      data_fim VARCHAR(50) NULL,
      imagem_url LONGTEXT NULL,
      publico_alvo VARCHAR(200) NULL,
      horario_realizacao VARCHAR(120) NULL,
      servicos_ofertados TEXT NULL,
      atividades_disponiveis TEXT NULL,
      categoria_flag VARCHAR(80) NULL DEFAULT 'Campanha',
      publicada TINYINT(1) NOT NULL DEFAULT 0,
      CONSTRAINT fk_camp_ubs FOREIGN KEY (ubs_id) REFERENCES ubs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  const [ubsRows] = await pool.query('SELECT COUNT(*) AS total FROM ubs');
  if (ubsRows[0].total === 0) {
    await pool.query(
      `INSERT INTO ubs (nome, bairro, endereco, telefone, horario_funcionamento, ativa, email, senha, \`nivel_permisão\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'UBS Santa Luzia',
        'Santa Luzia',
        'Rua Mozart Pinto, nº 418 - Centro, Canindé - CE, 62700-000',
        '(85) 99130-7051',
        'Segunda a Sexta-feira: 7h às 17h',
        1,
        'ubs.santaluzia@guiaubs.local',
        hashPassword('123456'),
        'ubs',
      ]
    );
  }

  // Garante um usuário administrador padrão caso não exista nenhum
  const [adminRows] = await pool.query(
    "SELECT id FROM ubs WHERE LOWER(`nivel_permisão`) = 'administrador' LIMIT 1"
  );
  if (adminRows.length === 0) {
    await pool.query(
      `INSERT INTO ubs (nome, bairro, endereco, telefone, horario_funcionamento, ativa, email, senha, \`nivel_permisão\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Administrador GuiaUBS',
        'Administração',
        'Secretaria Municipal de Saúde',
        '(85) 0000-0000',
        'Segunda a Sexta-feira: 8h às 17h',
        1,
        'admin@guiaubs.local',
        hashPassword('admin123'),
        'administrador',
      ]
    );
  }

  const [espRows] = await pool.query('SELECT COUNT(*) AS total FROM especialidades');
  if (espRows[0].total === 0) {
    const especialidades = [
      ['Clínico Geral', 'Atendimento para avaliação geral e acompanhamento de saúde.'],
      ['Ginecologista', 'Atendimento à saúde feminina em todas as fases da vida.'],
      ['Pediatra', 'Atendimento especializado para crianças e adolescentes.'],
      ['Cardiologista', 'Avaliação e acompanhamento da saúde cardiovascular.'],
      ['Dentista', 'Atendimento odontológico preventivo e clínico.'],
      ['Enfermeiro(a)', 'Acolhimento, curativos e acompanhamento de enfermagem.'],
    ];
    for (const [nome, descricao] of especialidades) {
      await pool.query('INSERT INTO especialidades (nome, descricao) VALUES (?, ?)', [nome, descricao]);
    }
  }

  await ensureUbsPublicCodes(pool);
}

export default pool;
