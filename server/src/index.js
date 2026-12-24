import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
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
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public');
const hasClientBuild = fs.existsSync(path.join(publicDir, 'index.html'));

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', api: 'GuiaUBS Node.js Backend' });
});

const apiRouter = express.Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', api: 'GuiaUBS Node.js Backend' });
});

apiRouter.use(async (_req, _res, next) => {
  try {
    await ensureSchemaAndSeed();
    next();
  } catch (err) {
    next(err);
  }
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/ubs', ubsRouter);
apiRouter.use('/especialidades', especialidadesRouter);
apiRouter.use('/atendimentos', atendimentosRouter);
apiRouter.use('/medicamentos', medicamentosRouter);
apiRouter.use('/vacinas', vacinasRouter);
apiRouter.use('/campanhas', campanhasRouter);

app.use('/api', apiRouter);
app.use(apiRouter);

if (hasClientBuild) {
  app.use(express.static(publicDir));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || !req.accepts('html')) return next();
    res.sendFile(path.join(publicDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({ status: 'ok', api: 'GuiaUBS Node.js Backend' });
  });
}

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

app.listen(PORT, '0.0.0.0', () => {
  console.log(`GuiaUBS rodando em http://localhost:${PORT}`);
});
