import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'guiaubs',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS !== undefined ? process.env.DB_PASS : '123',
  allowPublicKeyRetrieval: true,
  ...(String(process.env.DB_SSL || '').toLowerCase() === 'true'
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
});

let schemaInitialized = false;

export async function ensureSchemaAndSeed() {
  if (schemaInitialized) return;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ubs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(120) NOT NULL,
      bairro VARCHAR(100) NOT NULL,
      endereco VARCHAR(255) NULL,
      telefone VARCHAR(30) NULL,
      horario_funcionamento VARCHAR(120) NULL,
      imagem_url LONGTEXT NULL,
      ativa TINYINT(1) NOT NULL DEFAULT 1,
      email VARCHAR(150) NULL UNIQUE,
      senha VARCHAR(255) NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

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
      via_administracao VARCHAR(80) NULL,
      registro_anvisa VARCHAR(60) NULL,
      fabricante VARCHAR(120) NULL,
      lote_validade VARCHAR(100) NULL,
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
      imagem_url VARCHAR(255) NULL,
      publicada TINYINT(1) NOT NULL DEFAULT 0,
      CONSTRAINT fk_camp_ubs FOREIGN KEY (ubs_id) REFERENCES ubs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  schemaInitialized = true;
}

export default pool;
