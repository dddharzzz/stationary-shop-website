# PSG iTech Stationary Store

A locally runnable college stationery store built with Next.js App Router, Tailwind CSS, Prisma, SQLite, and dynamically generated UPI QR codes.

## Requirements

- Node.js 20.9 or newer
- npm

## Local setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env`. Set a random `SESSION_SECRET` of at least 32 characters and set `ADMIN_PASSWORD` to the administrator password. The seed stores a bcrypt hash, not the plaintext password.

   ```powershell
   Copy-Item .env.example .env
   ```

3. Create the SQLite schema and seed the admin plus 10 sample products:

   ```powershell
   npm run db:setup
   ```

4. Start the development server:

   ```powershell
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). Sign in to the admin panel with `26c156@psgitech.ac.in` and the password supplied in `.env`. Students can register only with an `@psgitech.ac.in` address.

`npm run db:generate` regenerates Prisma Client after schema changes. `npm run db:push` applies schema changes without deleting existing data. The local database is stored at `prisma/dev.db`.
Seeded product illustrations are bundled in `public/products/`, so the catalog does not depend on third-party image hosts. Admins can use those local `/products/*.svg` paths or provide an HTTP(S) image URL.

## Checkout behavior

Checkout generates a QR for the UPI ID configured in the admin dashboard (default: `psgitechstore@okaxis`) with the exact quoted cart total. The current “Confirm Payment / Place Order” action is a local demo confirmation: it creates an order and deducts stock transactionally, but it does not verify payment with a bank or payment provider. Add a verified provider integration before accepting real payments.

Order timestamps are stored as instants and formatted for receipts in `Asia/Kolkata`. Receipt print styles hide the rest of the app when printing or saving to PDF.

## Checks

```powershell
npm test
npm run lint
npm run build
```

For an API smoke test, first start the application with `npm run start`, then run `npm run test:integration` in another terminal. It verifies auth, checkout, stock, order access, and admin product CRUD, then removes its temporary records.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
