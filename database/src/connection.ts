import dns from 'node:dns';
import mongoose from 'mongoose';

let dbConnected = false;

export async function connectDatabase(mongoUri?: string): Promise<boolean> {
  const uri = mongoUri ?? process.env.MONGODB_URI ?? '';
  if (!uri) {
    console.warn('[DB] MONGODB_URI is not set. Running without active MongoDB connection.');
    dbConnected = false;
    return false;
  }

  try {
    if (uri.startsWith('mongodb+srv://')) {
      // Avoid c-ares local stub ECONNREFUSED on Windows SRV lookups
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    dbConnected = true;
    console.info(`[DB] Connected to MongoDB (database: ${mongoose.connection.name}).`);
    return true;
  } catch (error) {
    dbConnected = false;
    console.warn('[DB] MongoDB connection unavailable:', (error as Error).message);
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  dbConnected = false;
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
