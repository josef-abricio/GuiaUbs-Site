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
      conditions.push('(nome_comercial LIKE ? OR principio_ativo LIKE ?)');
      const like = `%${String(req.query.q).trim()}%`;
      params.push(like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(`SELECT * FROM medicamentos ${whereSql} ORDER BY id DESC`, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const body = req.body;
    if (!body.nome_comercial || String(body.nome_comercial).trim() === '') {
      return res.status(400).json({ erro: 'nome_comercial é obrigatório.' });
    }

    const [result] = await pool.query(
      `INSERT INTO medicamentos (ubs_id, nome_comercial, status, principio_ativo, dosagem, via_administracao, registro_anvisa, fabricante, lote_validade, disponibilidade_local, caf_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(body.ubs_id || 1),
        body.nome_comercial,
        body.status ?? 'Disponível',
        body.principio_ativo ?? null,
        body.dosagem ?? null,
        body.via_administracao ?? null,
        body.registro_anvisa ?? null,
        body.fabricante ?? null,
        body.lote_validade ?? null,
        body.disponibilidade_local === 'caf' ? 'caf' : 'ubs',
        body.caf_url ?? null,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM medicamentos WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT * FROM medicamentos WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ erro: 'Medicamento não encontrado.' });
    }
    const atual = existing[0];
    const body = req.body;

    await pool.query(
      `UPDATE medicamentos
       SET nome_comercial = ?, status = ?, principio_ativo = ?, dosagem = ?, via_administracao = ?, registro_anvisa = ?, fabricante = ?, lote_validade = ?, disponibilidade_local = ?, caf_url = ?
       WHERE id = ?`,
      [
        body.nome_comercial ?? atual.nome_comercial,
        body.status ?? atual.status,
        Object.prototype.hasOwnProperty.call(body, 'principio_ativo') ? body.principio_ativo : atual.principio_ativo,
        Object.prototype.hasOwnProperty.call(body, 'dosagem') ? body.dosagem : atual.dosagem,
        Object.prototype.hasOwnProperty.call(body, 'via_administracao') ? body.via_administracao : atual.via_administracao,
        Object.prototype.hasOwnProperty.call(body, 'registro_anvisa') ? body.registro_anvisa : atual.registro_anvisa,
        Object.prototype.hasOwnProperty.call(body, 'fabricante') ? body.fabricante : atual.fabricante,
        Object.prototype.hasOwnProperty.call(body, 'lote_validade') ? body.lote_validade : atual.lote_validade,
        Object.prototype.hasOwnProperty.call(body, 'disponibilidade_local')
          ? body.disponibilidade_local === 'caf'
            ? 'caf'
            : 'ubs'
          : atual.disponibilidade_local || 'ubs',
        Object.prototype.hasOwnProperty.call(body, 'caf_url') ? body.caf_url : atual.caf_url,
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM medicamentos WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM medicamentos WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: 'Medicamento não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
