import { z } from "zod";
import {
  insertUserSchema,
  insertSpinSchema,
  insertTransactionSchema,
  users,
  spins,
  transactions,
} from "./schema";

// Define API route schemas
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
      path: "/api/auth/register",
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: "POST" as const,
      path: "/api/auth/login",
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
      path: "/api/auth/logout",
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: "GET" as const,
      path: "/api/auth/me",
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  wheel: {
    spin: route({
      method: "POST",
      path: "/api/wheel/spin",
      input: z.object({
        wheelType: z.enum(["big", "small"]),
        betAmount: z.number(),
      }),
      output: z.object({
        prizeLabel: z.string(), // Nome do prêmio sorteado (incluindo "NADA")
        payout: z.number(), // Valor do prêmio (0 para físicos e NADA)
        targetAngle: z.number(), // ✅ Ângulo onde deve parar (0-360°)
        newBalance: z.number(), // Saldo atualizado após aposta
        numero: z.number().optional(), // Número visual (1-8)
      }),
    }),
    claimPrize: route({
      method: "POST",
      path: "/api/wheel/claim-prize",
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
      path: "/api/wallet/balance",
      responses: {
        200: z.object({ balance: z.number() }),
      },
    },
    deposit: {
      method: "POST" as const,
      path: "/api/wallet/deposit",
      input: z.object({ amount: z.number() }), // amount in cents
      responses: {
        201: z.custom<typeof transactions.$inferSelect>(),
      },
    },
    withdraw: {
      method: "POST" as const,
      path: "/api/wallet/withdraw",
      input: z.object({
        amount: z.number(), // amount in cents
        pixKey: z.string().optional(),
      }),
      responses: {
        201: z.custom<typeof transactions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    history: {
      method: "GET" as const,
      path: "/api/wallet/history",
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
      path: "/api/referral/stats",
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
      path: "/api/admin/stats",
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
      path: "/api/admin/users",
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
    affiliates: {
      method: "GET" as const,
      path: "/api/admin/affiliates",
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
      path: "/api/admin/transactions",
      responses: {
        200: z.array(
          z.custom<typeof transactions.$inferSelect & { username: string }>(),
        ),
      },
    },
    pendingWithdrawals: {
      method: "GET" as const,
      path: "/api/admin/withdrawals/pending",
      responses: {
        200: z.array(
          z.custom<typeof transactions.$inferSelect & { username: string }>(),
        ),
      },
    },
    approveWithdrawal: {
      method: "POST" as const,
      path: "/api/admin/withdrawals/:id/approve",
      responses: {
        200: z.custom<typeof transactions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    rejectWithdrawal: {
      method: "POST" as const,
      path: "/api/admin/withdrawals/:id/reject",
      responses: {
        200: z.custom<typeof transactions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    userDetails: {
      method: "GET" as const,
      path: "/api/admin/users/:id",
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
          recentDeposits: z.array(z.custom<typeof transactions.$inferSelect>()),
          recentWithdrawals: z.array(
            z.custom<typeof transactions.$inferSelect>(),
          ),
        }),
        404: errorSchemas.notFound,
      },
    },
    createUser: {
      method: "POST" as const,
      path: "/api/admin/users",
      input: z.object({
        username: z.string(),
        password: z.string(),
        email: z.string().optional(),
        phone: z.string().optional(),
        role: z.enum(["user", "admin", "affiliate", "manager"]).optional(),
        balance: z.number().optional(),
        isDemo: z.boolean().optional(),
      }),
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateUser: {
      method: "PUT" as const,
      path: "/api/admin/users/:id",
      input: z.object({
        username: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        role: z.enum(["user", "admin", "affiliate", "manager"]).optional(),
        password: z.string().optional(),
        balance: z.number().optional(),
        balanceRollover: z.number().optional(),
        balanceBonus: z.number().optional(),
        balanceBlocked: z.number().optional(),
        balanceAffiliate: z.number().optional(),
        balanceDemo: z.number().optional(),
        referralCode: z.string().optional(),
        isDemo: z.boolean().optional(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    wheelConfig: {
      method: "GET" as const,
      path: "/api/admin/wheel-config",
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
      path: "/api/admin/wheel-config",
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
      path: "/api/admin/affiliates/:id/commission",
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
      path: "/api/admin/set-skip-ratio/:userId",
      input: z.object({
        skipRatio: z.number().min(0).max(100),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    affiliateSkipStats: {
      method: "GET" as const,
      path: "/api/admin/affiliate-skip-stats/:affiliateId",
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
      path: "/api/affiliate/stats",
      responses: {
        200: z.object({
          referralCode: z.string(),
          referralCount: z.number(),
          totalEarnings: z.number(),
          balanceAffiliate: z.number(),
          commissionRate: z.number(),
          isAffiliate: z.boolean(),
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
      path: "/api/affiliate/withdraw",
      input: z.object({
        amount: z.number(),
        pixKey: z.string(),
      }),
      responses: {
        201: z.custom<typeof transactions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    withdrawals: {
      method: "GET" as const,
      path: "/api/affiliate/withdrawals",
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
