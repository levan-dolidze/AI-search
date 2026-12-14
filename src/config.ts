import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const config = {
  model: process.env.AI_MODEL ?? 'claude-haiku-5-5',
  port: Number(process.env.PORT ?? 3001),
  allowedOrigin: process.env.ALLOWED_ORIGIN ?? 'https://localhost:4200',
  dotnetApiUrl: required('DOTNET_API_URL'),
  gatewayUsername: required('GATEWAY_USERNAME'),
  gatewayPassword: required('GATEWAY_PASSWORD'),
};
