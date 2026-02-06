import mysql from 'mysql2/promise';
import { config } from '../config';
import logger from '../utils/logger';

class Database {
    private pool: mysql.Pool | null = null;

    async connect(): Promise<void> {
        try {
            this.pool = mysql.createPool({
                host: config.database.host,
                port: config.database.port,
                user: config.database.user,
                password: config.database.password,
                database: config.database.database,
                connectionLimit: config.database.connectionLimit,
                queueLimit: config.database.queueLimit,
                waitForConnections: true,
            });

            // Test connection
            const connection = await this.pool.getConnection();
            logger.info('MySQL connected successfully');
            connection.release();
        } catch (error) {
            logger.error('MySQL connection error:', error);
            throw error;
        }
    }

    getPool(): mysql.Pool {
        if (!this.pool) {
            throw new Error('Database not initialized. Call connect() first.');
        }
        return this.pool;
    }

    async query<T = any>(sql: string, params?: any[]): Promise<T> {
        const pool = this.getPool();
        const [rows] = await pool.execute(sql, params);
        return rows as T;
    }

    async disconnect(): Promise<void> {
        if (this.pool) {
            await this.pool.end();
            logger.info('MySQL disconnected');
        }
    }
}

export default new Database();
