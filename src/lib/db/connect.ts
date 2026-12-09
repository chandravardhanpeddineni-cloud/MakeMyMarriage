import mongoose from "mongoose";
import { readServerEnv } from "@/lib/env/server";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseConnectionCache: MongooseCache | undefined;
}

const cache = (globalThis.mongooseConnectionCache ??= {
  connection: null,
  promise: null,
});

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cache.connection) return cache.connection;

  const { MONGODB_URI } = readServerEnv();
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI must be configured before connecting to MongoDB.");
  }

  cache.promise ??= mongoose.connect(MONGODB_URI);

  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}
