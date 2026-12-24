# The Parliament

The alumni network of Jawahar Navodaya Vidyalaya, Navegaon Khairi, Nagpur. It is run by the Nagpur Navodaya Alumni Welfare and Charitable Association (NNAWCA) and live at **[nnawca.org](https://nnawca.org)**.

Alumni use it to find batchmates, register for events, post and message, join groups, list their businesses and become members.

## Navodayans, build this with us

Are you from JNV Nagpur, or from any other JNV? This network is built by a small volunteer team, and we would love your help. You can **write code** or **sponsor the work**.

It serves one school today, but the database is designed for more than one. What you build here could help other JNVs later.

### Write code

1. Pick an [open issue](https://github.com/sndatarkar/the-parliament/issues) and comment that you are taking it. Have your own idea? [Open an issue](https://github.com/sndatarkar/the-parliament/issues/new) first, so we can agree on it before you spend time.
2. Fork the repository and make your change on a new branch. [Set it up on your computer](#run-it-on-your-computer) with the steps below.
3. Run the [checks](#check-your-change).
4. Open a pull request to `master`. Say what you changed and why, and tell us your JNV and batch if you like.

First time contributing to a project like this? Small fixes are welcome: a typo, a confusing message, a page that looks wrong on your phone.

Please keep in mind:

- **Never add real member details, passwords or keys** to code, issues or screenshots. This repository is public.
- **Found a security problem?** Email [admin@nnawca.org](mailto:admin@nnawca.org) instead of opening an issue.
- Merged pull requests go live on nnawca.org and are posted automatically to the [shubhamdatarkar.com/community](https://shubhamdatarkar.com/community) feed.

### Sponsor the work

- **Help pay the running costs** at **[nnawca.org/development](https://nnawca.org/development)**, by UPI, card or netbanking. Individuals can give from ₹100 and companies from ₹2,500. The money goes to NNAWCA, and the page lists what the site costs each year: database, file storage, video calls, email and domain.
- **Sponsor the developers' time or a feature** you want to see. Write to [admin@nnawca.org](mailto:admin@nnawca.org).

Can't do either right now? Share this page with a Navodayan who can.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or later and [Docker](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/<your-username>/the-parliament.git
cd the-parliament
npm ci
cp .env.example .env
```

Open `.env` and set `AUTH_SECRET` to any long random text. Then start the database, add sample data and run the site:

```bash
docker compose -f docker/docker-compose.yml up -d
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

Open [localhost:3000](http://localhost:3000) and sign in with a sample account:

| Account | Email | Password |
|---|---|---|
| Member | `priya.sharma@example.com` | `Password123!` |
| Admin | `you@example.com` | `ChangeMe123!` |

Payments, email, file uploads and video calls need their own keys, but the rest of the site runs without them. Warnings about Upstash Redis in the terminal are harmless on your computer.

## Check your change

```bash
npx tsc --noEmit
npm test
npm run lint
```

The first two must pass. Lint still reports some older problems, so just make sure you add no new ones. If your change has real logic, add a test for it in `tests/`.

## Find your way around

| Where | What |
|---|---|
| `src/app/` | Pages and API routes |
| `src/modules/` | Features: feed, events, groups, membership, messaging and more |
| `src/components/` | Shared interface parts |
| `prisma/schema.prisma` | Database tables |
| [CLAUDE.md](CLAUDE.md) | Code conventions and project structure in detail |
| [DECISIONS.md](DECISIONS.md) | What we are building and why |

Built with Next.js, TypeScript, Tailwind CSS, PostgreSQL and Prisma.
