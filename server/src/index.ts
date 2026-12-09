import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import petsRoutes from './routes/pets';
import productsRoutes from './routes/products';
import ordersRoutes from './routes/orders';
import appointmentsRoutes from './routes/appointments';
import blogRoutes from './routes/blog';
import adminRoutes from './routes/admin';
import chatbotRoutes from './routes/chatbot';
import socialRoutes from './routes/social';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
);
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'amigao-pet', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/pets', petsRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/chatbot', chatbotRoutes);
// Alias amigável para o Webhook da Meta/Facebook
app.use('/api/webhooks', chatbotRoutes);

// Em produção (Render), serve o frontend compilado em client/dist
const clientDistPath = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDistPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(clientDistPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send('Amigão Pet API rodando. Compile o frontend com npm run build.');
    }
  });
});

app.listen(PORT, () => {
  console.log(`🐾 Amigão Pet servidor rodando na porta ${PORT}`);
});
