import { z } from "zod";
import {
  insertUserSchema,
  insertSpinSchema,
  users,
  spins,
  deposits,
  withdrawals,
} from "./schema";

export const API_PREFIX = "x7k9m2";

export const ROUTES = {
  auth: {
    login: `/api/${API_PREFIX}/u/signin`,
    register: `/api/${API_PREFIX}/u/create`,
    logout: `/api/${API_PREFIX}/u/end`,
    me: `/api/${API_PREFIX}/u/current`,
    setup2FA: `/api/${API_PREFIX}/u/mfa/init`,
    verify2FA: `/api/${API_PREFIX}/u/mfa/check`,
    disable2FA: `/api/${API_PREFIX}/u/mfa/off`,
    csrfToken: `/api/${API_PREFIX}/u/token`,
    actionToken: `/api/${API_PREFIX}/u/action`,
  },
  wallet: {
    balance: `/api/${API_PREFIX}/w/info`,
    deposit: `/api/${API_PREFIX}/w/add`,
    withdraw: `/api/${API_PREFIX}/w/out`,
    demoReload: `/api/${API_PREFIX}/w/reset`,
    demoWithdraw: `/api/${API_PREFIX}/w/demo-out`,
    history: `/api/${API_PREFIX}/w/log`,
  },
  deposits: {
    create: `/api/${API_PREFIX}/d/new`,
    status: (id: number | string) => `/api/${API_PREFIX}/d/${id}/check`,
    webhook: `/api/${API_PREFIX}/d/hook`,
  },
  withdrawals: {
    create: `/api/${API_PREFIX}/x/new`,
    status: (id: number | string) => `/api/${API_PREFIX}/x/${id}/check`,
  },
  wheel: {
    spin: `/api/${API_PREFIX}/r/play`,
    config: `/api/${API_PREFIX}/r/setup`,
    testSync: `/api/${API_PREFIX}/r/test`,
    lastBets: `/api/${API_PREFIX}/r/recent`,
  },
  profile: {
    update: `/api/${API_PREFIX}/p/edit`,
    changePassword: `/api/${API_PREFIX}/p/pwd`,
    cpf: `/api/${API_PREFIX}/p/doc`,
    history: `/api/${API_PREFIX}/p/log`,
  },
  notifications: {
    list: `/api/${API_PREFIX}/n/list`,
    markRead: (id: number | string) => `/api/${API_PREFIX}/n/${id}/read`,
    markAllRead: `/api/${API_PREFIX}/n/read-all`,
  },
  affiliate: {
    stats: `/api/${API_PREFIX}/a/info`,
    commissions: `/api/${API_PREFIX}/a/earnings`,
    withdraw: `/api/${API_PREFIX}/a/payout`,
    link: `/api/${API_PREFIX}/a/ref`,
    withdrawals: `/api/${API_PREFIX}/a/wd-list`,
  },
  manager: {
    stats: `/api/${API_PREFIX}/m/info`,
    inviteLink: `/api/${API_PREFIX}/m/ref`,
    promoteAffiliate: (userId: number | string) => `/api/${API_PREFIX}/m/promote/${userId}`,
    affiliates: `/api/${API_PREFIX}/m/team`,
    updateAffiliateCommission: (affiliateId: number | string) => `/api/${API_PREFIX}/m/aff/${affiliateId}/comm`,
    updateSubManagerCommission: (subMgrId: number | string) => `/api/${API_PREFIX}/m/sub-mgr/${subMgrId}/comm`,
    createDemo: `/api/${API_PREFIX}/m/demo`,
  },
  admin: {
    users: `/api/${API_PREFIX}/adm/users`,
    user: (id: number | string) => `/api/${API_PREFIX}/adm/users/${id}`,
    createUser: `/api/${API_PREFIX}/adm/users/new`,
    updateUser: (id: number | string) => `/api/${API_PREFIX}/adm/users/${id}/edit`,
    deleteUser: (id: number | string) => `/api/${API_PREFIX}/adm/users/${id}/remove`,
    deposits: `/api/${API_PREFIX}/adm/deps`,
    approveDeposit: (id: number | string) => `/api/${API_PREFIX}/adm/deps/${id}/ok`,
    rejectDeposit: (id: number | string) => `/api/${API_PREFIX}/adm/deps/${id}/no`,
    withdrawals: `/api/${API_PREFIX}/adm/wds`,
    pendingWithdrawals: `/api/${API_PREFIX}/adm/wds/pending`,
    withdrawalHistory: `/api/${API_PREFIX}/adm/wds/history`,
    approveWithdrawal: (id: number | string) => `/api/${API_PREFIX}/adm/wds/${id}/ok`,
    rejectWithdrawal: (id: number | string) => `/api/${API_PREFIX}/adm/wds/${id}/no`,
    wd2faVerify: `/api/${API_PREFIX}/adm/wd-2fa/verify`,
    wd2faStatus: `/api/${API_PREFIX}/adm/wd-2fa/status`,
    wdApproveToken: `/api/${API_PREFIX}/adm/wds/approve-token`,
    addBalance: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/bal`,
    toggleDemo: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/demo`,
    setDemoMultiplier: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/mult`,
    setSkipRatio: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/skip`,
    toggleCpaMode: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/cpa`,
    skipStats: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/skipinfo`,
    promoteManager: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/mgr`,
    demoteManager: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/demgr`,
    setManagerCommission: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/mgr-comm`,
    setAffiliateCommission: (userId: number | string) => `/api/${API_PREFIX}/adm/aff/${userId}/comm`,
    managers: `/api/${API_PREFIX}/adm/mgrs`,
    admins: `/api/${API_PREFIX}/adm/list`,
    affiliates: `/api/${API_PREFIX}/adm/affiliates`,
    paymentGateway: `/api/${API_PREFIX}/adm/gw`,
    testPaymentGateway: `/api/${API_PREFIX}/adm/gw/test`,
    wheelConfig: `/api/${API_PREFIX}/adm/wheel`,
    updateWheelConfig: `/api/${API_PREFIX}/adm/wheel/edit`,
    skipJump: `/api/${API_PREFIX}/adm/skipjump`,
    auditLogs: `/api/${API_PREFIX}/adm/audit`,
    stats: `/api/${API_PREFIX}/adm/stats`,
    financialStats: `/api/${API_PREFIX}/adm/fin`,
    guardStatus: `/api/${API_PREFIX}/adm/guard`,
    spins: `/api/${API_PREFIX}/adm/spins`,
    spinsUser: `/api/${API_PREFIX}/adm/spins/:userId`,
    affiliateCommissions: `/api/${API_PREFIX}/adm/aff-comm`,
    transactions: `/api/${API_PREFIX}/adm/txns`,
    affiliateSkipStats: (affiliateId: number | string) => `/api/${API_PREFIX}/adm/aff/${affiliateId}/skip`,
    resetUserTwoFactor: (userId: number | string) => `/api/${API_PREFIX}/adm/users/${userId}/reset-2fa`,
  },
  referral: {
    stats: `/api/${API_PREFIX}/ref/info`,
  },
} as const;

export function getApiPrefix(): string {
  return API_PREFIX;
}

export function buildRoute(path: string): string {
  return `/api/${API_PREFIX}${path}`;
}

const route = <
  T extends { method: string; path: string; input?: any; output?: any },
>(
  config: T,
) => config;

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    register: {
      method: "POST" as const,
      path: ROUTES.auth.register,
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: "POST" as const,
      path: ROUTES.auth.login,
      input: z.object({
        username: z.string(),
        password: z.string(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: "POST" as const,
      path: ROUTES.auth.logout,
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: "GET" as const,
      path: ROUTES.auth.me,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  wheel: {
    spin: route({
      method: "POST",
      path: ROUTES.wheel.spin,
      input: z.object({
        wheelType: z.enum(["big", "small"]),
        betAmount: z.number(),
      }),
      output: z.object({
        prizeLabel: z.string(),
        payout: z.number(),
        targetAngle: z.number(),
        newBalance: z.number(),
        numero: z.number().optional(),
        innerPrize: z.string().optional(),
        innerPayout: z.number().optional(),
        innerAngle: z.number().optional(),
        innerNumero: z.number().optional(),
        outerPrize: z.string().nullable().optional(),
        outerPayout: z.number().optional(),
        outerAngle: z.number().nullable().optional(),
        outerNumero: z.number().nullable().optional(),
        totalPayout: z.number().optional(),
        spinBoth: z.boolean().optional(),
      }),
    }),
    claimPrize: route({
      method: "POST",
      path: `${ROUTES.wheel.spin}/claim`,
      input: z.object({
        payout: z.number(),
      }),
      output: z.object({
        newBalance: z.number(),
      }),
    }),
  },
  wallet: {
    balance: {
      method: "GET" as const,
      path: ROUTES.wallet.balance,
      responses: {
        200: z.object({ balance: z.number(), isDemo: z.boolean().optional(), balanceRollover: z.number().optional() }),
      },
    },
    deposit: {
      method: "POST" as const,
      path: ROUTES.wallet.deposit,
      input: z.object({ amount: z.number() }),
      responses: {
        201: z.custom<typeof deposits.$inferSelect>(),
      },
    },
    withdraw: {
      method: "POST" as const,
      path: ROUTES.wallet.withdraw,
      input: z.object({
        amount: z.number(),
        pixKey: z.string().optional(),
        password: z.string().min(1, "Senha obrigatória"),
      }),
      responses: {
        201: z.custom<typeof withdrawals.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    history: {
      method: "GET" as const,
      path: ROUTES.wallet.history,
      responses: {
        200: z.array(z.object({
          ref: z.string(),
          type: z.string(),
          amount: z.number(),
          status: z.string(),
          createdAt: z.date().nullable(),
        })),
      },
    },
  },
  referral: {
    stats: {
      method: "GET" as const,
      path: ROUTES.referral.stats,
      responses: {
        200: z.object({
          referralCode: z.string(),
          referralCount: z.number(),
          totalEarnings: z.number(),
        }),
      },
    },
  },
  admin: {
    stats: {
      method: "GET" as const,
      path: ROUTES.admin.stats,
      responses: {
        200: z.object({
          totalUsers: z.number(),
          newUsersInPeriod: z.number(),
          totalSpins: z.number(),
          depositsGenerated: z.number(),
          depositsGeneratedCount: z.number(),
          depositsPaid: z.number(),
          depositsPaidCount: z.number(),
          ticketMedio: z.number(),
          withdrawalsGenerated: z.number(),
          withdrawalsGeneratedCount: z.number(),
          withdrawalsApproved: z.number(),
          withdrawalsApprovedCount: z.number(),
          firstDeposit: z.number(),
          firstDepositCount: z.number(),
          profit: z.number(),
          totalAffiliates: z.number(),
          commissionsPaid: z.number(),
          scratchCardsSold: z.number(),
          prizesPaid: z.number(),
          prizesWinnersCount: z.number(),
          periodStart: z.string(),
          periodEnd: z.string(),
        }),
      },
    },
    users: {
      method: "GET" as const,
      path: ROUTES.admin.users,
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
    affiliates: {
      method: "GET" as const,
      path: ROUTES.admin.affiliates,
      responses: {
        200: z.array(
          z.object({
            id: z.number(),
            username: z.string(),
            phone: z.string().nullable(),
            referralCode: z.string().nullable(),
            affiliateCommission: z.number().nullable(),
            balanceAffiliate: z.number().nullable(),
            referralCount: z.number(),
            earnings: z.number(),
            skipRatio: z.number().nullable(),
            createdAt: z.string(),
          }),
        ),
      },
    },
    transactions: {
      method: "GET" as const,
      path: ROUTES.admin.transactions,
      responses: {
        200: z.array(z.any()),
      },
    },
    pendingWithdrawals: {
      method: "GET" as const,
      path: ROUTES.admin.pendingWithdrawals,
      responses: {
        200: z.array(z.any()),
      },
    },
    withdrawalHistory: {
      method: "GET" as const,
      path: ROUTES.admin.withdrawalHistory,
      responses: {
        200: z.array(z.any()),
      },
    },
    manualApproveWithdrawal: {
      method: "POST" as const,
      path: `/api/${API_PREFIX}/adm/wds/:id/manual-ok`,
      responses: {
        200: z.custom<typeof withdrawals.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    approveWithdrawal: {
      method: "POST" as const,
      path: `/api/${API_PREFIX}/adm/wds/:id/ok`,
      responses: {
        200: z.custom<typeof withdrawals.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    rejectWithdrawal: {
      method: "POST" as const,
      path: `/api/${API_PREFIX}/adm/wds/:id/no`,
      responses: {
        200: z.custom<typeof withdrawals.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    wd2faVerify: {
      method: "POST" as const,
      path: `/api/${API_PREFIX}/adm/wd-2fa/verify`,
      responses: {
        200: z.object({ ok: z.boolean(), expiresAt: z.string() }),
      },
    },
    wd2faStatus: {
      method: "GET" as const,
      path: `/api/${API_PREFIX}/adm/wd-2fa/status`,
      responses: {
        200: z.object({ active: z.boolean(), expiresAt: z.string().optional() }),
      },
    },
    wdApproveToken: {
      method: "POST" as const,
      path: `/api/${API_PREFIX}/adm/wds/approve-token`,
      responses: {
        200: z.object({ token: z.string() }),
      },
    },
    userDetails: {
      method: "GET" as const,
      path: `/api/${API_PREFIX}/adm/users/:id`,
      responses: {
        200: z.object({
          user: z.custom<typeof users.$inferSelect>(),
          stats: z.object({
            totalDeposits: z.number(),
            totalWithdrawals: z.number(),
            totalDepositValue: z.number(),
            totalWithdrawalValue: z.number(),
            scratchCardsPurchased: z.number(),
            prizesWon: z.number(),
          }),
          recentDeposits: z.array(z.custom<typeof deposits.$inferSelect>()),
          recentWithdrawals: z.array(z.custom<typeof withdrawals.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
      },
    },
    createUser: {
      method: "POST" as const,
      path: ROUTES.admin.createUser,
      input: z.object({
        username: z.string(),
        password: z.string(),
        email: z.string().optional(),
        phone: z.string().optional(),
        role: z.enum(["user", "admin", "affiliate", "manager"]).optional(),
        isDemo: z.boolean().optional(),
        balance: z.number().optional(),
        balanceDemo: z.number().optional(),
        affiliateCommission: z.number().min(0).max(100).optional(),
        skipRatio: z.number().min(0).max(100).optional(),
      }),
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateUser: {
      method: "PUT" as const,
      path: `/api/${API_PREFIX}/adm/users/:id/edit`,
      input: z.object({
        username: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        role: z.enum(["user", "admin", "affiliate", "manager"]).optional(),
        password: z.string().optional(),
        referralCode: z.string().optional(),
        isDemo: z.boolean().optional(),
        balance: z.number().optional(),
        balanceRollover: z.number().optional(),
        balanceBonus: z.number().optional(),
        balanceBlocked: z.number().optional(),
        balanceAffiliate: z.number().optional(),
        balanceDemo: z.number().optional(),
        affiliateCommission: z.number().min(0).max(100).optional(),
        skipRatio: z.number().min(0).max(100).optional(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    wheelConfig: {
      method: "GET" as const,
      path: ROUTES.admin.wheelConfig,
      responses: {
        200: z.object({
          small: z.array(z.object({
            numero: z.number(),
            premio: z.string(),
            valorNumerico: z.number(),
            peso: z.number(),
          })),
          big: z.array(z.object({
            numero: z.number(),
            premio: z.string(),
            valorNumerico: z.number(),
            peso: z.number(),
          })),
        }),
      },
    },
    updateWheelConfig: {
      method: "PUT" as const,
      path: ROUTES.admin.updateWheelConfig,
      input: z.object({
        wheelType: z.enum(["small", "big"]),
        weights: z.array(z.object({
          numero: z.number(),
          peso: z.number(),
        })),
      }),
      responses: {
        200: z.object({ success: z.boolean() }),
      },
    },
    setAffiliateCommission: {
      method: "PUT" as const,
      path: `/api/${API_PREFIX}/adm/aff/:id/comm`,
      input: z.object({
        commission: z.number().min(0).max(100),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    setSkipRatio: {
      method: "PUT" as const,
      path: `/api/${API_PREFIX}/adm/users/:userId/skip`,
      input: z.object({
        skipRatio: z.number().min(0).max(100),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    toggleCpaMode: {
      method: "PUT" as const,
      path: `/api/${API_PREFIX}/adm/users/:userId/cpa`,
      input: z.object({
        cpaMode: z.boolean(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    affiliateSkipStats: {
      method: "GET" as const,
      path: `/api/${API_PREFIX}/adm/aff/:affiliateId/skip`,
      responses: {
        200: z.object({
          countedDeposits: z.number(),
          skippedDeposits: z.number(),
        }),
        404: errorSchemas.notFound,
      },
    },
  },
  affiliate: {
    stats: {
      method: "GET" as const,
      path: ROUTES.affiliate.stats,
      responses: {
        200: z.object({
          referralCode: z.string(),
          referralCount: z.number(),
          totalEarnings: z.number(),
          balanceAffiliate: z.number(),
          commissionRate: z.number(),
          isAffiliate: z.boolean(),
          twoFactorEnabled: z.boolean().optional(),
          referredUsers: z.array(z.object({
            id: z.number(),
            username: z.string(),
            createdAt: z.string(),
            totalDeposits: z.number(),
            commissionEarned: z.number(),
          })),
        }),
      },
    },
    withdraw: {
      method: "POST" as const,
      path: ROUTES.affiliate.withdraw,
      input: z.object({
        amount: z.number(),
        pixKey: z.string(),
        pixKeyType: z.enum(["cpf", "telefone", "email", "aleatoria"]),
        password: z.string().min(1, "Senha obrigatória"),
        twoFactorCode: z.string().length(6).optional(),
      }),
      responses: {
        201: z.custom<typeof withdrawals.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    withdrawals: {
      method: "GET" as const,
      path: ROUTES.affiliate.withdrawals,
      responses: {
        200: z.array(z.object({
          id: z.number(),
          amount: z.number(),
          status: z.string(),
          pixKey: z.string().nullable(),
          createdAt: z.string(),
        })),
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>,
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
