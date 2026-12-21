import { Router } from 'express';
import pool from '../config/database.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const conditions = [];
    const params = [];

    if (req.query.ubs_id) {
      conditions.push('ubs_id = ?');
      params.push(Number(req.query.ubs_id));
    }
    if (req.query.q && String(req.query.q).trim() !== '') {
      conditions.push('(nome LIKE ? OR publico_alvo LIKE ?)');
      const like = `%${String(req.query.q).trim()}%`;
      params.push(like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(`SELECT * FROM vacinas ${whereSql} ORDER BY id ASC`, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const body = req.body;
    if (!body.nome || String(body.nome).trim() === '') {
      return res.status(400).json({ erro: 'nome da vacina é obrigatório.' });
    }

    const [result] = await pool.query(
      `INSERT INTO vacinas (ubs_id, nome, disponivel, publico_alvo, data_prevista)
       VALUES (?, ?, ?, ?, ?)`,
      [
        Number(body.ubs_id || 1),
        body.nome,
        body.disponivel !== undefined ? (body.disponivel ? 1 : 0) : 1,
        body.publico_alvo ?? 'Todas as idades',
        body.data_prevista ?? 'A definir',
      ]
    );

    const [rows] = await pool.query('SELECT * FROM vacinas WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT * FROM vacinas WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ erro: 'Vacina não encontrada.' });
    }
    const atual = existing[0];
    const body = req.body;

    await pool.query(
      'UPDATE vacinas SET nome = ?, disponivel = ?, publico_alvo = ?, data_prevista = ? WHERE id = ?',
      [
        body.nome ?? atual.nome,
        body.disponivel !== undefined ? (body.disponivel ? 1 : 0) : Number(atual.disponivel),
        body.publico_alvo ?? atual.publico_alvo,
        body.data_prevista ?? atual.data_prevista,
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM vacinas WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM vacinas WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: 'Vacina não encontrada.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
