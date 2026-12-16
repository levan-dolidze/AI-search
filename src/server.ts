import cors from 'cors';
import express from 'express';
import { chatRouter } from './chat/chat.routes';
import { searchRouter } from './search/search.routes';
import { config } from './shared/config';

const app = express();
app.use(cors({ origin: config.allowedOrigin }));
app.use(express.json());

app.use('/ai/search', searchRouter);
app.use('/ai/chat', chatRouter);

app.listen(config.port, () => console.log(`ai-search listening on http://localhost:${config.port}`));
