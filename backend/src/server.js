const { createDatabase } = require('./db/database');
const createApp = require('./app');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  const db = await createDatabase();
  const app = createApp(db);

  const server = app.listen(PORT, () => {
    console.log(`VERVE E-Commerce API running at http://localhost:${PORT}`);
  });

  function shutdown() {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});
