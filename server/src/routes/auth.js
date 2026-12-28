import { Router } from 'express';
import pool from '../config/database.js';
import { verifyPassword } from '../helpers/auth.js';

const router = Router();

const PUBLIC_COLUMNS =
  'id, nome, bairro, endereco, telefone, horario_funcionamento, imagem_url, ativa, email, `nivel_permisão`, responsavel, codigo_publico';

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const senha = req.body?.senha === undefined || req.body?.senha === null ? '' : String(req.body.senha);

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    }

    const [rows] = await pool.query(
      `SELECT ${PUBLIC_COLUMNS}, senha FROM ubs WHERE LOWER(email) = ? LIMIT 1`,
      [email]
    );
    const ubs = rows[0];

    if (!ubs || !verifyPassword(senha, ubs.senha)) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    if (Number(ubs.ativa) !== 1) {
      return res.status(403).json({ erro: 'Unidade inativa. Procure o administrador.' });
    }

    delete ubs.senha;
    res.json(ubs);
  } catch (err) {
    next(err);
  }
});

export default router;
