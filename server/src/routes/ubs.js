import { Router } from 'express';
import pool from '../config/database.js';
import { hashPassword } from '../helpers/auth.js';
import { generateUniqueUbsPublicCode } from '../helpers/publicCode.js';

const router = Router();

const UBS_COLUMNS =
  'id, nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email, `nivel_permisão`, responsavel, codigo_publico';
const PUBLIC_UBS_COLUMNS =
  'id, nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, codigo_publico';

function normalizeNivel(nivel) {
  const val = String(nivel ?? 'ubs').trim().toLowerCase();
  return val === 'administrador' ? 'administrador' : 'ubs';
}

router.get('/resumo', async (_req, res, next) => {
  try {
    const [[ubsStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_ubs,
        SUM(CASE WHEN ativa = 1 THEN 1 ELSE 0 END) AS ubs_ativas,
        SUM(CASE WHEN LOWER(\`nivel_permisão\`) = 'administrador' THEN 1 ELSE 0 END) AS total_admins
      FROM ubs
    `);
    const [[campStats]] = await pool.query('SELECT COUNT(*) AS total FROM campanhas');
    const [[vacStats]] = await pool.query('SELECT COUNT(*) AS total FROM vacinas');
    const [[medStats]] = await pool.query('SELECT COUNT(*) AS total FROM medicamentos');
    const [[atendStats]] = await pool.query('SELECT COUNT(*) AS total FROM atendimentos_ubs');

    res.json({
      total_ubs: Number(ubsStats?.total_ubs || 0),
      ubs_ativas: Number(ubsStats?.ubs_ativas || 0),
      total_admins: Number(ubsStats?.total_admins || 0),
      total_campanhas: Number(campStats?.total || 0),
      total_vacinas: Number(vacStats?.total || 0),
      total_medicamentos: Number(medStats?.total || 0),
      total_atendimentos: Number(atendStats?.total || 0),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/codigo/:codigo', async (req, res, next) => {
  try {
    const codigo = String(req.params.codigo || '').trim();
    if (!codigo) {
      return res.status(400).json({ erro: 'Código da unidade é obrigatório.' });
    }
    const [rows] = await pool.query(
      `SELECT ${PUBLIC_UBS_COLUMNS} FROM ubs WHERE codigo_publico = ? LIMIT 1`,
      [codigo]
    );
    if (rows.length === 0) {
      return res.status(404).json({ erro: 'Unidade não encontrada para este QR Code.' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const ativaParam = String(req.query.ativa ?? '').trim().toLowerCase();
    const conditions = [];
    const params = [];

    if (ativaParam === '1' || ativaParam === 'true') {
      conditions.push('ativa = 1');
    }
    if (q) {
      conditions.push('(nome LIKE ? OR bairro LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT ${UBS_COLUMNS} FROM ubs ${whereSql} ORDER BY id ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(`SELECT ${UBS_COLUMNS} FROM ubs WHERE id = ?`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ erro: 'UBS não encontrada.' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      nome,
      bairro,
      endereco,
      telefone,
      horario_funcionamento,
      imagem_url,
      ativa,
      email,
      senha,
      nivel_permisão,
      responsavel,
    } = req.body;

    if (!nome || !bairro || !endereco || !telefone || !horario_funcionamento) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: nome, bairro, endereco, telefone, horario_funcionamento.',
      });
    }

    const emailNorm = email ? String(email).trim().toLowerCase() : null;
    if (emailNorm) {
      const [existing] = await pool.query('SELECT id FROM ubs WHERE LOWER(email) = ? LIMIT 1', [
        emailNorm,
      ]);
      if (existing.length > 0) {
        return res.status(409).json({ erro: 'E-mail já cadastrado.' });
      }
    }

    if (senha !== undefined && senha !== null && String(senha).length > 0 && String(senha).length < 6) {
      return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const senhaHash =
      senha !== undefined && senha !== null && String(senha).length > 0
        ? hashPassword(String(senha))
        : null;

    const codigoPublico = await generateUniqueUbsPublicCode(pool, nome);

    const [result] = await pool.query(
      `INSERT INTO ubs (nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email, senha, \`nivel_permisão\`, responsavel, codigo_publico)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(nome).trim(),
        String(bairro).trim(),
        String(endereco).trim(),
        String(telefone).trim(),
        String(horario_funcionamento).trim(),
        imagem_url ?? null,
        ativa !== undefined ? (ativa ? 1 : 0) : 1,
        emailNorm,
        senhaHash,
        normalizeNivel(nivel_permisão),
        responsavel ? String(responsavel).trim() : null,
        codigoPublico,
      ]
    );

    const [rows] = await pool.query(`SELECT ${UBS_COLUMNS} FROM ubs WHERE id = ?`, [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'E-mail já cadastrado.' });
    }
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT * FROM ubs WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ erro: 'UBS não encontrada.' });
    }
    const atual = existing[0];
    const body = req.body;

    const nivelAtual = atual['nivel_permisão'] || 'ubs';
    const novoNivel =
      body['nivel_permisão'] !== undefined ? normalizeNivel(body['nivel_permisão']) : nivelAtual;

    await pool.query(
      `UPDATE ubs
       SET nome = ?, bairro = ?, endereco = ?, telefone = ?, horario_funcionamento = ?, imagem_url = ?, ativa = ?, email = ?, \`nivel_permisão\` = ?, responsavel = ?
       WHERE id = ?`,
      [
        body.nome ?? atual.nome,
        body.bairro ?? atual.bairro,
        body.endereco ?? atual.endereco,
        body.telefone ?? atual.telefone,
        body.horario_funcionamento ?? atual.horario_funcionamento,
        Object.prototype.hasOwnProperty.call(body, 'imagem_url') ? body.imagem_url : atual.imagem_url,
        body.ativa !== undefined ? (body.ativa ? 1 : 0) : Number(atual.ativa),
        Object.prototype.hasOwnProperty.call(body, 'email') ? body.email : atual.email,
        novoNivel,
        Object.prototype.hasOwnProperty.call(body, 'responsavel')
          ? body.responsavel
            ? String(body.responsavel).trim()
            : null
          : atual.responsavel,
        id,
      ]
    );

    const [rows] = await pool.query(`SELECT ${UBS_COLUMNS} FROM ubs WHERE id = ?`, [id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/senha', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const senha = req.body?.senha === undefined || req.body?.senha === null ? '' : String(req.body.senha);

    if (senha.length < 6) {
      return res.status(400).json({ erro: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }

    const [existing] = await pool.query('SELECT id FROM ubs WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ erro: 'UBS não encontrada.' });
    }

    await pool.query('UPDATE ubs SET senha = ? WHERE id = ?', [hashPassword(senha), id]);
    res.json({ ok: true, mensagem: 'Senha atualizada com sucesso.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM ubs WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: 'UBS não encontrada.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
