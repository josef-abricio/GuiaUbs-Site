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

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(`SELECT * FROM campanhas ${whereSql} ORDER BY id DESC`, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const body = req.body;
    if (!body.titulo || String(body.titulo).trim() === '') {
      return res.status(400).json({ erro: 'titulo da campanha é obrigatório.' });
    }

    const [result] = await pool.query(
      `INSERT INTO campanhas (
        ubs_id, titulo, descricao, localizacao, data_inicio, data_fim, imagem_url,
        publico_alvo, horario_realizacao, servicos_ofertados, atividades_disponiveis, categoria_flag, publicada
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(body.ubs_id || 1),
        body.titulo,
        body.descricao ?? 'Descrição sobre a campanha.',
        body.localizacao ?? 'UBS Santa Luzia',
        body.data_inicio ?? null,
        body.data_fim ?? null,
        body.imagem_url ?? null,
        body.publico_alvo ?? null,
        body.horario_realizacao ?? null,
        body.servicos_ofertados ?? null,
        body.atividades_disponiveis ?? null,
        body.categoria_flag && String(body.categoria_flag).trim() !== ''
          ? String(body.categoria_flag).trim()
          : 'Campanha',
        body.publicada !== undefined ? (body.publicada ? 1 : 0) : 0,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM campanhas WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/publicar', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT id FROM campanhas WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ erro: 'Campanha não encontrada.' });
    }
    await pool.query('UPDATE campanhas SET publicada = 1 WHERE id = ?', [id]);
    const [rows] = await pool.query('SELECT * FROM campanhas WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT * FROM campanhas WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ erro: 'Campanha não encontrada.' });
    }
    const atual = existing[0];
    const body = req.body;

    await pool.query(
      `UPDATE campanhas
       SET titulo = ?, descricao = ?, localizacao = ?, data_inicio = ?, data_fim = ?, imagem_url = ?,
           publico_alvo = ?, horario_realizacao = ?, servicos_ofertados = ?, atividades_disponiveis = ?, categoria_flag = ?, publicada = ?
       WHERE id = ?`,
      [
        body.titulo ?? atual.titulo,
        body.descricao ?? atual.descricao,
        body.localizacao ?? atual.localizacao,
        Object.prototype.hasOwnProperty.call(body, 'data_inicio') ? body.data_inicio : atual.data_inicio,
        Object.prototype.hasOwnProperty.call(body, 'data_fim') ? body.data_fim : atual.data_fim,
        Object.prototype.hasOwnProperty.call(body, 'imagem_url') ? body.imagem_url : atual.imagem_url,
        Object.prototype.hasOwnProperty.call(body, 'publico_alvo') ? body.publico_alvo : atual.publico_alvo,
        Object.prototype.hasOwnProperty.call(body, 'horario_realizacao')
          ? body.horario_realizacao
          : atual.horario_realizacao,
        Object.prototype.hasOwnProperty.call(body, 'servicos_ofertados')
          ? body.servicos_ofertados
          : atual.servicos_ofertados,
        Object.prototype.hasOwnProperty.call(body, 'atividades_disponiveis')
          ? body.atividades_disponiveis
          : atual.atividades_disponiveis,
        Object.prototype.hasOwnProperty.call(body, 'categoria_flag')
          ? body.categoria_flag && String(body.categoria_flag).trim() !== ''
            ? String(body.categoria_flag).trim()
            : 'Campanha'
          : atual.categoria_flag || 'Campanha',
        body.publicada !== undefined ? (body.publicada ? 1 : 0) : Number(atual.publicada),
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM campanhas WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM campanhas WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: 'Campanha não encontrada.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
