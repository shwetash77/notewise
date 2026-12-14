import mongoose from 'mongoose';
import { createApp } from './app';
import { config } from './config';

async function main() {
  await mongoose.connect(config.MONGODB_URI);
  console.log('MongoDB connected');

  const { app, stop } = await createApp();
  const server = app.listen(config.PORT, () => {
    console.log(`NoteWise listening on :${config.PORT}  (REST /api, GraphQL /graphql, health /health)`);
  });

  const shutdown = async () => {
    server.close();
    await stop();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
