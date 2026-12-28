import { Router } from 'express';
import pool from '../config/database.js';

export const especialidadesRouter = Router();
export const atendimentosRouter = Router();

function todayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeDateOnly(value) {
  if (!value) return null;
  const str = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return str;
}

especialidadesRouter.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, nome, descricao FROM especialidades ORDER BY nome ASC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

especialidadesRouter.post('/', async (req, res, next) => {
  try {
    const { nome, descricao } = req.body;
    if (!nome || !descricao) {
      return res.status(400).json({ erro: 'Informe nome e descricao da especialidade.' });
    }
    const [result] = await pool.query('INSERT INTO especialidades (nome, descricao) VALUES (?, ?)', [
      nome,
      descricao,
    ]);
    const [rows] = await pool.query('SELECT id, nome, descricao FROM especialidades WHERE id = ?', [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

atendimentosRouter.get('/', async (req, res, next) => {
  try {
    const conditions = [];
    const params = [];

    if (req.query.ubs_id) {
      conditions.push('a.ubs_id = ?');
      params.push(Number(req.query.ubs_id));
    }
    if (req.query.q && String(req.query.q).trim() !== '') {
      conditions.push('(e.nome LIKE ? OR e.descricao LIKE ?)');
      const like = `%${String(req.query.q).trim()}%`;
      params.push(like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT
        a.id, a.ubs_id, a.especialidade_id,
        a.seg, a.ter, a.qua, a.qui, a.sex, a.sab, a.dom,
        a.status_atendimento,
        a.aviso_flag,
        a.informacoes_adicionais,
        DATE_FORMAT(a.data_inicio, '%Y-%m-%d') AS data_inicio,
        e.nome AS especialidade_nome,
        e.descricao AS especialidade_descricao
       FROM atendimentos_ubs a
       INNER JOIN especialidades e ON e.id = a.especialidade_id
       ${whereSql}
       ORDER BY a.id ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

atendimentosRouter.post('/', async (req, res, next) => {
  try {
    const body = req.body;
    const ubsId = Number(body.ubs_id || 1);
    const espId = Number(body.especialidade_id || 0);

    if (espId <= 0) {
      return res.status(400).json({ erro: 'especialidade_id é obrigatório.' });
    }

    const days = [
      body.seg ? 1 : 0,
      body.ter ? 1 : 0,
      body.qua ? 1 : 0,
      body.qui ? 1 : 0,
      body.sex ? 1 : 0,
      body.sab ? 1 : 0,
      body.dom ? 1 : 0,
    ];
    const statusAtendimento =
      body.status_atendimento && String(body.status_atendimento).trim() !== ''
        ? String(body.status_atendimento).trim()
        : 'Atendimento normal';
    const avisoFlag =
      body.aviso_flag && String(body.aviso_flag).trim() !== ''
        ? String(body.aviso_flag).trim()
        : null;
    const informacoesAdicionais =
      body.informacoes_adicionais && String(body.informacoes_adicionais).trim() !== ''
        ? String(body.informacoes_adicionais).trim()
        : null;
    const dataInicio = normalizeDateOnly(body.data_inicio) || todayDateKey();

    const [existing] = await pool.query(
      'SELECT id FROM atendimentos_ubs WHERE ubs_id = ? AND especialidade_id = ?',
      [ubsId, espId]
    );

    let targetId;
    let statusCode;

    if (existing.length > 0) {
      targetId = existing[0].id;
      statusCode = 200;
      await pool.query(
        'UPDATE atendimentos_ubs SET seg = ?, ter = ?, qua = ?, qui = ?, sex = ?, sab = ?, dom = ?, status_atendimento = ?, aviso_flag = ?, informacoes_adicionais = ?, data_inicio = ? WHERE id = ?',
        [...days, statusAtendimento, avisoFlag, informacoesAdicionais, dataInicio, targetId]
      );
    } else {
      statusCode = 201;
      const [result] = await pool.query(
        'INSERT INTO atendimentos_ubs (ubs_id, especialidade_id, seg, ter, qua, qui, sex, sab, dom, status_atendimento, aviso_flag, informacoes_adicionais, data_inicio) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          ubsId,
          espId,
          ...days,
          statusAtendimento,
          avisoFlag,
          informacoesAdicionais,
          dataInicio,
        ]
      );
      targetId = result.insertId;
    }

    const [rows] = await pool.query(
      `SELECT a.*, DATE_FORMAT(a.data_inicio, '%Y-%m-%d') AS data_inicio,
        e.nome AS especialidade_nome, e.descricao AS especialidade_descricao
       FROM atendimentos_ubs a
       INNER JOIN especialidades e ON e.id = a.especialidade_id
       WHERE a.id = ?`,
      [targetId]
    );
    res.status(statusCode).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

atendimentosRouter.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT * FROM atendimentos_ubs WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ erro: 'Atendimento não encontrado.' });
    }
    const atual = existing[0];
    const body = req.body;

    await pool.query(
      'UPDATE atendimentos_ubs SET seg = ?, ter = ?, qua = ?, qui = ?, sex = ?, sab = ?, dom = ?, status_atendimento = ?, aviso_flag = ?, informacoes_adicionais = ?, data_inicio = ? WHERE id = ?',
      [
        body.seg !== undefined ? (body.seg ? 1 : 0) : Number(atual.seg),
        body.ter !== undefined ? (body.ter ? 1 : 0) : Number(atual.ter),
        body.qua !== undefined ? (body.qua ? 1 : 0) : Number(atual.qua),
        body.qui !== undefined ? (body.qui ? 1 : 0) : Number(atual.qui),
        body.sex !== undefined ? (body.sex ? 1 : 0) : Number(atual.sex),
        body.sab !== undefined ? (body.sab ? 1 : 0) : Number(atual.sab),
        body.dom !== undefined ? (body.dom ? 1 : 0) : Number(atual.dom),
        body.status_atendimento !== undefined
          ? String(body.status_atendimento).trim() || 'Atendimento normal'
          : atual.status_atendimento || 'Atendimento normal',
        body.aviso_flag !== undefined
          ? body.aviso_flag && String(body.aviso_flag).trim() !== ''
            ? String(body.aviso_flag).trim()
            : null
          : atual.aviso_flag || null,
        body.informacoes_adicionais !== undefined
          ? body.informacoes_adicionais && String(body.informacoes_adicionais).trim() !== ''
            ? String(body.informacoes_adicionais).trim()
            : null
          : atual.informacoes_adicionais || null,
        normalizeDateOnly(body.data_inicio) ||
          (atual.data_inicio
            ? String(atual.data_inicio).slice(0, 10)
            : todayDateKey()),
        id,
      ]
    );

    const [rows] = await pool.query(
      `SELECT a.*, DATE_FORMAT(a.data_inicio, '%Y-%m-%d') AS data_inicio,
        e.nome AS especialidade_nome, e.descricao AS especialidade_descricao
       FROM atendimentos_ubs a
       INNER JOIN especialidades e ON e.id = a.especialidade_id
       WHERE a.id = ?`,
      [id]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

atendimentosRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM atendimentos_ubs WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: 'Atendimento não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
