const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

const seedDatabase = async () => {
  console.log('🔄 Starting Database Seeding...');
  
  // Create temporary connection without database name to ensure DB exists
  const tempConnection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  try {
    const dbName = process.env.DB_NAME || 'dana_sentra_db';
    console.log(`🔨 Creating database if not exists: ${dbName}`);
    await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await tempConnection.end();

    // Reconnect with database pool
    const db = require('../config/db');
    const schemaPath = path.join(__dirname, '../../../database/schema.sql');
    
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`schema.sql not found at path: ${schemaPath}`);
    }

    console.log('📖 Reading schema.sql...');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    // Split queries by semicolon (excluding commented lines and handling quotes)
    // A simple regex approach works for our clean schema.sql file
    const queries = schemaSql
      .split(/;\s*$/m)
      .map(q => q.trim())
      .filter(q => q.length > 0 && !q.startsWith('--'));

    console.log(`🔌 Executing ${queries.length} SQL queries...`);
    const connection = await db.getConnection();
    
    // Disable foreign key checks during seed to prevent ordering issues
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');

    for (let i = 0; i < queries.length; i++) {
      const query = queries[i];
      try {
        await connection.query(query);
      } catch (err) {
        console.error(`❌ Error in query #${i + 1}:`);
        console.error(query);
        throw err;
      }
    }

    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    connection.release();

    console.log('✅ Database successfully seeded and initialized!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:');
    console.error(error);
    process.exit(1);
  }
};

seedDatabase();
