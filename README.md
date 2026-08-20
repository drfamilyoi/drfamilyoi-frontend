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

## Source structure

```text
src/
├── apis/                  # API clients when backend integration begins
├── components/            # Reusable UI components
├── hooks/                 # Shared React state and behavior
├── pages/
│   ├── admin/             # Admin workspace and styles
│   ├── auth/              # Authentication page exports
│   └── portal/            # Patient, Caregiver and Pharmacist portal
├── services/              # Authentication and browser-storage services
├── App.jsx                # Top-level role routing only
└── main.jsx               # React entry point
```

New business screens belong in the matching `pages` domain. Reusable visual elements belong in `components`, reusable state in `hooks`, backend calls in `apis`, and non-visual application logic in `services`.

The Vite development server accepts LocalTunnel subdomains through `server.allowedHosts` in `vite.config.js`.
