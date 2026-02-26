const parseCorsOrigins = (value: string | undefined): string[] => {
  if (!value?.trim()) return ['http://localhost:3001', 'http://127.0.0.1:3001'];
  return value
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
};

export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  corsOrigins: parseCorsOrigins(
    process.env.CORS_ORIGIN ?? 'http://localhost:3001,http://127.0.0.1:3001',
  ),
  jwt: {
    secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production-min-32',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  },
  mongodb: {
    uri: process.env.MONGODB_URI ?? 'mongodb://localhost:27017/warehouse',
  },
});
