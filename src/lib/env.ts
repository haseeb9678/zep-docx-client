import { z } from "zod";

const clientEnvSchema = z.object({
  apiUrl: z.url().default("http://localhost:5000"),
  graphqlUrl: z.url().default("http://localhost:5000/graphql"),
  appName: z.string().trim().min(1).default("Zep Docx"),
});

export const clientEnv = clientEnvSchema.parse({
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  graphqlUrl: process.env.NEXT_PUBLIC_GRAPHQL_URL,
  appName: process.env.NEXT_PUBLIC_APP_NAME,
});
