import { Router } from 'express';
import pool from '../config/database.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email FROM ubs ORDER BY id ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      'SELECT id, nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email FROM ubs WHERE id = ?',
      [id]
    );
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
    const { nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email } = req.body;
    if (!nome || !bairro || !endereco || !telefone || !horario_funcionamento) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: nome, bairro, endereco, telefone, horario_funcionamento.',
      });
    }

    const [result] = await pool.query(
      `INSERT INTO ubs (nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nome,
        bairro,
        endereco,
        telefone,
        horario_funcionamento,
        imagem_url ?? null,
        ativa !== undefined ? (ativa ? 1 : 0) : 1,
        email ?? null,
      ]
    );

    const [rows] = await pool.query(
      'SELECT id, nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email FROM ubs WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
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

    await pool.query(
      `UPDATE ubs
       SET nome = ?, bairro = ?, endereco = ?, telefone = ?, horario_funcionamento = ?, imagem_url = ?, ativa = ?, email = ?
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
        id,
      ]
    );

    const [rows] = await pool.query(
      'SELECT id, nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email FROM ubs WHERE id = ?',
      [id]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
