/**
 * Nefra SMS — Database Setup Script
 * Run with: node scripts/setup-db.js
 * This creates the database, applies schema.sql, and seeds initial data.
 */

const { Client } = require('pg')
const fs = require('fs')
const path = require('path')
require('dotenv').config()

const {
  DB_HOST = 'localhost',
  DB_PORT = '5432',
  DB_USERNAME = 'postgres',
  DB_PASSWORD = 'postgres',
  DB_NAME = 'nefra_sms',
} = process.env

async function run() {
  console.log('🚀 Nefra SMS — Database Setup')
  console.log(`   Host:     ${DB_HOST}:${DB_PORT}`)
  console.log(`   User:     ${DB_USERNAME}`)
  console.log(`   Database: ${DB_NAME}\n`)

  // ── Step 1: Connect to postgres (default db) to create nefra_sms ──────────
  const rootClient = new Client({
    host: DB_HOST, port: Number(DB_PORT),
    user: DB_USERNAME, password: DB_PASSWORD,
    database: 'postgres',
  })

  try {
    await rootClient.connect()
    console.log('✅ Connected to PostgreSQL')

    // Check if database already exists
    const res = await rootClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`, [DB_NAME]
    )

    if (res.rowCount === 0) {
      await rootClient.query(`CREATE DATABASE "${DB_NAME}"`)
      console.log(`✅ Database "${DB_NAME}" created`)
    } else {
      // Drop and recreate to get a clean slate
      await rootClient.query(`DROP DATABASE "${DB_NAME}"`)
      await rootClient.query(`CREATE DATABASE "${DB_NAME}"`)
      console.log(`✅ Database "${DB_NAME}" dropped and recreated (clean slate)`)
    }

    await rootClient.end()
  } catch (err) {
    console.error('❌ Failed to connect to PostgreSQL:', err.message)
    console.error('\n   Check your .env file:')
    console.error('   DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD\n')
    process.exit(1)
  }

  // ── Step 2: Connect to nefra_sms and apply schema ─────────────────────────
  const dbClient = new Client({
    host: DB_HOST, port: Number(DB_PORT),
    user: DB_USERNAME, password: DB_PASSWORD,
    database: DB_NAME,
  })

  try {
    await dbClient.connect()

    // Apply schema.sql
    const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql')
    const schema = fs.readFileSync(schemaPath, 'utf8')
    await dbClient.query(schema)
    console.log('✅ Schema applied (database/schema.sql)')

    // Apply seed.sql
    const seedPath = path.join(__dirname, '..', 'src', 'database', 'seed.sql')
    const seed = fs.readFileSync(seedPath, 'utf8')
    await dbClient.query(seed)
    console.log('✅ Seed data applied (src/database/seed.sql)')

    await dbClient.end()
  } catch (err) {
    console.error('❌ Failed to apply schema/seed:', err.message)
    await dbClient.end().catch(() => {})
    process.exit(1)
  }

  console.log('\n🎉 Database setup complete!')
  console.log('\n   Login credentials:')
  console.log('   School Admin : admin@nefraacademy.com  /  Admin@1234')
  console.log('   Super Admin  : superadmin@nefrasms.com /  Admin@1234')
  console.log('\n   Now run: npm run dev\n')
}

run()
