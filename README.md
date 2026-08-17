# An Dược · All-in-one Web Prototype

Clickable React + Vite prototype covering four roles:

- Patient (`lan@anduoc.vn`)
- Caregiver (`hoang@anduoc.vn`)
- Pharmacist (`duocsi@anduoc.vn`)
- Admin (`admin@anduoc.vn`)

Use `Demo@2026` as the prototype password. Authentication, registration, OTP, pharmacist approval, role routing, medical workflows, consultations, wallets, offline synchronization, and Admin operations are frontend simulations backed by local browser state.

## Run locally

```bash
npm install
npm run dev
```

## Verification

```bash
npm run lint
npm run build
```

The Vite development server accepts LocalTunnel subdomains through `server.allowedHosts` in `vite.config.js`.
