import { Redis } from "@upstash/redis";

export function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL ??
    process.env.UPSTASH_REDIS_REST_URL ??
    "";
  const token =
    process.env.KV_REST_API_TOKEN ??
    process.env.UPSTASH_REDIS_REST_TOKEN ??
    "";
  return url && token ? { url, token } : null;
}

const config = getRedisConfig();

export const redis = config
  ? new Redis(config)
  : null;
