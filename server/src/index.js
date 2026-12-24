import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { ensureSchemaAndSeed } from './config/database.js';
import authRouter from './routes/auth.js';
import ubsRouter from './routes/ubs.js';
import { especialidadesRouter, atendimentosRouter } from './routes/agenda.js';
import medicamentosRouter from './routes/medicamentos.js';
import vacinasRouter from './routes/vacinas.js';
import campanhasRouter from './routes/campanhas.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 8000);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.use(async (_req, _res, next) => {
  try {
    await ensureSchemaAndSeed();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/', (_req, res) => {
  res.json({ status: 'ok', api: 'GuiaUBS Node.js Backend' });
});

app.use('/auth', authRouter);
app.use('/ubs', ubsRouter);
app.use('/especialidades', especialidadesRouter);
app.use('/atendimentos', atendimentosRouter);
app.use('/medicamentos', medicamentosRouter);
app.use('/vacinas', vacinasRouter);
app.use('/campanhas', campanhasRouter);

app.use((_req, res) => {
  res.status(404).json({ erro: 'Endpoint não encontrado.' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({
    erro: 'Erro interno no servidor.',
    detalhe: err.message,
  });
});

app.listen(PORT, () => {
  console.log(`GuiaUBS API rodando em http://localhost:${PORT}`);
});
