#!/bin/bash
# CourtBook one-time setup: installs dependencies, adds shadcn/ui and runs the checks.
# Run it by double-clicking in Finder, or: bash setup.command
set -e
cd "$(dirname "$0")"

echo "==> Node version: $(node -v)"

echo "==> Installing dependencies"
npm install next@latest react@latest react-dom@latest drizzle-orm @neondatabase/serverless zod
npm install -D "typescript@npm:@typescript/typescript6@^6.0.2" "@typescript/native@npm:typescript@^7.0.2" @types/node @types/react @types/react-dom tailwindcss @tailwindcss/postcss \
  eslint eslint-config-next@latest prettier prettier-plugin-tailwindcss drizzle-kit dotenv tsx vitest \
  @faker-js/faker

echo "==> Adding shadcn/ui + Button"
npx --yes shadcn@latest init --yes --defaults
npx --yes shadcn@latest add button --yes

echo "==> Formatting and checking"
npm run format
npm run lint
SKIP_ENV_VALIDATION=1 npm run typecheck

echo ""
echo "All done. Next: create the Neon project, put DATABASE_URL in .env.local,"
echo "then run: npm run db:generate && npm run db:migrate && npm run db:seed && npm run dev"
