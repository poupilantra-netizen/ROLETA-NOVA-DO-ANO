# ROLETA 2026 - Scratch Card Gaming Platform

## Overview

ROLETA 2026 is a mobile-first gaming platform featuring spinning wheel games with cash and physical prizes. The application includes user authentication, wallet management, referral programs, and a comprehensive admin dashboard for managing users, transactions, and game operations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, built using Vite
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom casino-themed design tokens (dark theme with gold/neon blue accents)
- **Animations**: Framer Motion for wheel spinning animations and transitions
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express
- **API Design**: RESTful endpoints with typed routes defined in `shared/routes.ts`
- **Authentication**: Passport.js with local strategy, session-based auth using express-session
- **Password Security**: scrypt hashing with salt

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with schema defined in `shared/schema.ts`
- **Session Store**: connect-pg-simple for persistent sessions
- **Schema Validation**: drizzle-zod for automatic Zod schema generation from database tables

### Key Data Models
- **Users**: Account info, balance (stored in cents), referral codes, admin flag
- **Spins**: Game history with wheel type, prize label, and payout
- **Transactions**: Deposits, withdrawals, and referral bonuses with status tracking

### Game Logic
- Two wheel types: "big" (physical prizes) and "small" (cash prizes in cents)
- Weighted random prize selection with backend-controlled outcomes
- Spin cost deducted from user balance before result calculation

### Build System
- Development: Vite dev server with HMR
- Production: esbuild for server bundling, Vite for client build
- Path aliases: `@/` for client source, `@shared/` for shared code

## External Dependencies

### Database
- PostgreSQL database (connection via `DATABASE_URL` environment variable)
- Drizzle Kit for schema migrations (`npm run db:push`)

### Authentication & Security
- express-session for session management
- Passport.js with passport-local strategy
- connect-pg-simple for PostgreSQL session storage
- **Two-Factor Authentication (2FA)**: TOTP-based using `otpauth` library
  - Compatible with Google Authenticator, Authy, and similar apps
  - 6-digit codes with 30-second period, SHA1 algorithm
  - 8 backup codes (SHA256 hashed) for account recovery
  - Backup codes are consumed on use to prevent replay attacks
  - Admin can configure 2FA via UI with QR code
- **Response Sanitization**: `sanitizeUser()` removes password, twoFactorSecret, and twoFactorBackupCodes from all API responses
- **Rate Limiting**: Multi-tier protection (login: 5/15min, register: 3/hour, financial: 10/min, admin: 50/min, global: 100/min)
- **Security Headers**: Helmet middleware with environment-aware CSP
- **Admin Protection**: 
  - `PROTECTED_ADMIN_ID`: Protects admin from modification by other admins (currently: 10344)
  - `ADMIN_RECOVERY_TOKEN`: Required for privilege escalation (role changes to admin/manager)
  - **Single Admin Enforcement**: AdminGuard on startup automatically demotes any unauthorized admins, ensuring only PROTECTED_ADMIN_ID retains admin status
  - **Register Route Hardening**: Public registration only passes whitelisted fields (username, password, referredBy) and hardcodes isAdmin=false, role='user'
  - **Session Fixation Protection**: Sessions are regenerated after successful login and 2FA verification
- **Critical Route Protection**:
  - All sensitive admin routes require 2FA verification
  - **Action Token System**: One-time tokens required for ALL admin mutations (createUser, updateUser, deleteUser, setAffiliateCommission, setSkipRatio, toggleDemo, updateDemoMultiplier, updateWheelConfig, setManagerCommission, demoteManager)
  - Tokens bound to: action type, target ID, user ID, IP address, 5-minute expiry
  - Audit logging on all mutations (user CRUD, withdrawals, deposits, commissions)
  - Role/isAdmin changes require recovery token in addition to 2FA
  - Protected admin cannot be modified by other admin accounts
  - **Admin Balance Editing**: Admin has full authority to edit user balance fields (balance, balanceRollover, balanceBonus, balanceBlocked, balanceAffiliate, balanceDemo) directly through the user edit form
- **API Security**:
  - **Route Obfuscation**: All API routes use secret prefix defined in `shared/routes.ts` with mapped short names (auth→u, wallet→w, deposits→d, withdrawals→x, wheel→r, profile→p, affiliate→a, manager→m, admin→adm)
  - ID encryption using AES-256-GCM (server/utils/crypto.ts)
  - Origin validation blocks requests from curl/Postman in production
  - CSRF token protection for all POST/PUT/DELETE requests
  - Security headers (X-Content-Type-Options, X-Frame-Options, X-XSS-Protection)

### UI Libraries
- Full shadcn/ui component suite (buttons, forms, dialogs, tables, etc.)
- Radix UI primitives for accessibility
- Lucide React for icons
- react-confetti for win celebrations

### Payment Integration
- **SimplifyBR**: Full PIX integration for deposits (QR code) and withdrawals (automatic PIX transfer)
- **Withdrawal Approval System** (implemented 2026-04):
  - Multi-layer security for approving withdrawals:
    1. Withdrawal-specific 5-minute 2FA session (`withdrawal_sessions` table)
    2. Hardcoded approval password verified with SHA-256 + timingSafeEqual (configurable via `WITHDRAWAL_APPROVAL_KEY` env var)
    3. HMAC-SHA256 anti-replay token per approval (3-minute TTL, single-use nonce)
    4. IP brute-force protection: 5 attempts then 15-minute block
    5. Rate limit: max 5 approvals/minute/IP
  - On approval: calls `simplifyService.makePayment()` → POST /pix/withdraw to SimplifyBR
  - On failure: withdrawal status set to "failed", error stored in `simplify_error` column
  - Rejection: refunds balance back to correct bucket (user or affiliate)
  - New DB columns on `withdrawals`: `pix_key_type`, `external_id`, `simplify_transaction_id`, `simplify_error`
  - New DB table: `withdrawal_sessions` (admin_id, expires_at)
  - Server module: `server/middleware/withdrawalSecurity.ts`
  - New admin routes: `wd2faVerify`, `wd2faStatus`, `wdApproveToken`
  - Frontend: `WithdrawalApprovalDialog` multi-step (2FA → password) in admin.tsx
- Transaction system supports deposits, withdrawals, and referral bonuses with status tracking

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret key for session encryption (defaults to fallback in development)