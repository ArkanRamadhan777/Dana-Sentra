const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Test database connection pool
    const connection = await db.getConnection();
    console.log('✅ MySQL Database connected successfully to', process.env.DB_NAME || 'dana_sentra_db');
    connection.release();

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
      console.log(`🔗 Health check available at http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server due to Database connection failure:');
    console.error(error.message);
    process.exit(1);
  }
};

startServer();
