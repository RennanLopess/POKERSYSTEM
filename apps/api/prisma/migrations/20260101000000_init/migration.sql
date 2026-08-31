-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DISABLED');

-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('ADMIN', 'MANAGER', 'CASHIER', 'TOURNAMENT_DIRECTOR', 'FLOOR', 'DEALER', 'BAR_ATTENDANT');

-- CreateEnum
CREATE TYPE "PermissionEffect" AS ENUM ('ALLOW', 'DENY');

-- CreateEnum
CREATE TYPE "PlayerStatus" AS ENUM ('PENDING_APPROVAL', 'ACTIVE', 'BLOCKED', 'INACTIVE', 'ANONYMIZED');

-- CreateEnum
CREATE TYPE "RegistrationSource" AS ENUM ('STAFF', 'STACKID', 'IMPORT');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL');

-- CreateEnum
CREATE TYPE "LedgerEntryType" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'TOURNAMENT_BUYIN', 'TOURNAMENT_PRIZE', 'TOURNAMENT_REFUND', 'CASH_GAME_BUYIN', 'CASH_GAME_CASHOUT', 'BAR_CONSUMPTION', 'TICKET_ISSUE', 'TICKET_USE', 'JACKPOT_PRIZE', 'RANKING_PRIZE', 'MANUAL_ADJUSTMENT', 'REVERSAL');

-- CreateEnum
CREATE TYPE "LedgerDirection" AS ENUM ('CREDIT', 'DEBIT');

-- CreateEnum
CREATE TYPE "CashRegisterType" AS ENUM ('TOURNAMENT', 'CASH_GAME', 'BAR', 'GENERAL', 'MOBILE');

-- CreateEnum
CREATE TYPE "CashRegisterSessionStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "PaymentMethodKind" AS ENUM ('CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'PIX', 'BANK_TRANSFER', 'INTERNAL_CREDIT', 'TICKET', 'COURTESY');

-- CreateEnum
CREATE TYPE "CostCenterKind" AS ENUM ('TOURNAMENT', 'CASH_GAME', 'BAR', 'ADMIN', 'MARKETING', 'OTHER');

-- CreateEnum
CREATE TYPE "TransactionDirection" AS ENUM ('IN', 'OUT');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'REVERSED');

-- CreateEnum
CREATE TYPE "TransactionCategory" AS ENUM ('TOURNAMENT_ENTRY', 'TOURNAMENT_PRIZE', 'CASH_GAME_BUYIN', 'CASH_GAME_CASHOUT', 'BAR_SALE', 'PLAYER_DEPOSIT', 'PLAYER_WITHDRAWAL', 'RAKE', 'JACKPOT', 'CASH_IN', 'CASH_OUT', 'EXPENSE', 'REVENUE', 'OTHER');

-- CreateEnum
CREATE TYPE "RecurrenceFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "PaymentIntentStatus" AS ENUM ('PENDING', 'PAID', 'EXPIRED', 'CANCELLED', 'FAILED');

-- CreateEnum
CREATE TYPE "TournamentType" AS ENUM ('SINGLE', 'MULTI_DAY', 'SATELLITE', 'FREEROLL');

-- CreateEnum
CREATE TYPE "TournamentStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'REGISTERING', 'RUNNING', 'PAUSED', 'FINAL_TABLE', 'FINISHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TournamentItemKind" AS ENUM ('BUYIN', 'REBUY', 'REENTRY', 'ADDON', 'BOUNTY', 'STAFF_FEE');

-- CreateEnum
CREATE TYPE "EntryStatus" AS ENUM ('REGISTERED', 'ACTIVE', 'ELIMINATED', 'ADVANCED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TableStatus" AS ENUM ('OPEN', 'BROKEN', 'FINAL');

-- CreateEnum
CREATE TYPE "CashGameType" AS ENUM ('NLHE', 'PLO4', 'PLO5', 'PLO6', 'LHE', 'DEALERS_CHOICE', 'MIXED');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "PlayerSessionStatus" AS ENUM ('SEATED', 'AWAY', 'LEFT');

-- CreateEnum
CREATE TYPE "ChipTransactionKind" AS ENUM ('BUY_IN', 'REBUY', 'CASH_OUT', 'TABLE_TRANSFER', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "WaitlistStatus" AS ENUM ('WAITING', 'CALLED', 'SEATED', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "RakeType" AS ENUM ('PERCENT', 'TIME', 'NONE');

-- CreateEnum
CREATE TYPE "StockMovementKind" AS ENUM ('IN', 'OUT', 'ADJUSTMENT', 'LOSS', 'RETURN');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('OPEN', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RankingRuleKind" AS ENUM ('FIXED_TABLE', 'DEFAULT_FORMULA', 'CUSTOM_FORMULA');

-- CreateEnum
CREATE TYPE "SeasonStatus" AS ENUM ('DRAFT', 'ACTIVE', 'FINISHED');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('AVAILABLE', 'USED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "JackpotScope" AS ENUM ('TOURNAMENT', 'CASH_GAME', 'BOTH');

-- CreateTable
CREATE TABLE "Club" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "taxId" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "logoUrl" TEXT,
    "addressStreet" TEXT,
    "addressNumber" TEXT,
    "addressComplement" TEXT,
    "addressDistrict" TEXT,
    "addressCity" TEXT,
    "addressState" TEXT,
    "addressZipCode" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'BRL',
    "timezone" TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    "locale" TEXT NOT NULL DEFAULT 'pt-BR',
    "requiredPlayerFields" JSONB NOT NULL DEFAULT '[]',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Club_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppSetting" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT,
    "entityId" TEXT,
    "before" JSONB,
    "after" JSONB,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "requestId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "phone" TEXT,
    "avatarUrl" TEXT,
    "passwordHash" TEXT NOT NULL,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "passwordChangedAt" TIMESTAMP(3),
    "staffRole" "StaffRole" NOT NULL DEFAULT 'CASHIER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "isSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorSecret" TEXT,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorConfirmedAt" TIMESTAMP(3),
    "twoFactorRecoveryCodes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "permissionsVersion" INTEGER NOT NULL DEFAULT 1,
    "lastLoginAt" TIMESTAMP(3),
    "lastLoginIp" TEXT,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sensitive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PermissionGroup" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "requiresTwoFactor" BOOLEAN NOT NULL DEFAULT false,
    "defaultStaffRole" "StaffRole" NOT NULL DEFAULT 'CASHIER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PermissionGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PermissionGroupPermission" (
    "groupId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,

    CONSTRAINT "PermissionGroupPermission_pkey" PRIMARY KEY ("groupId","permissionId")
);

-- CreateTable
CREATE TABLE "UserPermissionGroup" (
    "userId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserPermissionGroup_pkey" PRIMARY KEY ("userId","groupId")
);

-- CreateTable
CREATE TABLE "UserPermissionOverride" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "effect" "PermissionEffect" NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserPermissionOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "replacedById" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "revokedReason" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "code" INTEGER NOT NULL,
    "fullName" TEXT NOT NULL,
    "nickname" TEXT,
    "cpfEncrypted" TEXT,
    "cpfBlindIndex" TEXT,
    "birthDate" TIMESTAMP(3),
    "email" TEXT,
    "phone" TEXT,
    "photoUrl" TEXT,
    "documentType" TEXT,
    "documentNumber" TEXT,
    "addressStreet" TEXT,
    "addressNumber" TEXT,
    "addressComplement" TEXT,
    "addressDistrict" TEXT,
    "addressCity" TEXT,
    "addressState" TEXT,
    "addressZipCode" TEXT,
    "status" "PlayerStatus" NOT NULL DEFAULT 'ACTIVE',
    "registrationSource" "RegistrationSource" NOT NULL DEFAULT 'STAFF',
    "balance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "creditLimit" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "alertNote" TEXT,
    "consentAcceptedAt" TIMESTAMP(3),
    "consentVersion" TEXT,
    "marketingOptIn" BOOLEAN NOT NULL DEFAULT false,
    "anonymizedAt" TIMESTAMP(3),
    "appPasswordHash" TEXT,
    "appLastLoginAt" TIMESTAMP(3),
    "approvedByUserId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerGroup" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "color" TEXT NOT NULL DEFAULT '#C9A227',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerGroupMember" (
    "playerId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayerGroupMember_pkey" PRIMARY KEY ("playerId","groupId")
);

-- CreateTable
CREATE TABLE "PlayerAlert" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "severity" "AlertSeverity" NOT NULL DEFAULT 'INFO',
    "message" TEXT NOT NULL,
    "createdByUserId" TEXT,
    "resolvedByUserId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayerAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerLedgerEntry" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "type" "LedgerEntryType" NOT NULL,
    "direction" "LedgerDirection" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "balanceAfter" DECIMAL(14,2) NOT NULL,
    "description" TEXT NOT NULL,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "financialTransactionId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayerLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashRegister" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "CashRegisterType" NOT NULL DEFAULT 'GENERAL',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashRegister_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashRegisterSession" (
    "id" TEXT NOT NULL,
    "cashRegisterId" TEXT NOT NULL,
    "status" "CashRegisterSessionStatus" NOT NULL DEFAULT 'OPEN',
    "openedByUserId" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "openingAmount" DECIMAL(14,2) NOT NULL,
    "closedByUserId" TEXT,
    "closedAt" TIMESTAMP(3),
    "expectedAmount" DECIMAL(14,2),
    "countedAmount" DECIMAL(14,2),
    "difference" DECIMAL(14,2),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashRegisterSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentMethod" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "PaymentMethodKind" NOT NULL,
    "feePercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "affectsCashDrawer" BOOLEAN NOT NULL DEFAULT true,
    "requiresProvider" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CostCenter" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "kind" "CostCenterKind" NOT NULL DEFAULT 'OTHER',
    "parentId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CostCenter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialTransaction" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "cashRegisterSessionId" TEXT,
    "paymentMethodId" TEXT NOT NULL,
    "costCenterId" TEXT,
    "playerId" TEXT,
    "direction" "TransactionDirection" NOT NULL,
    "category" "TransactionCategory" NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'CONFIRMED',
    "amount" DECIMAL(14,2) NOT NULL,
    "netAmount" DECIMAL(14,2) NOT NULL,
    "feeAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "description" TEXT NOT NULL,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "paymentIntentId" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledByUserId" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "reversalOfId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecurringEntry" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "direction" "TransactionDirection" NOT NULL,
    "category" "TransactionCategory" NOT NULL DEFAULT 'EXPENSE',
    "costCenterId" TEXT,
    "paymentMethodId" TEXT NOT NULL,
    "frequency" "RecurrenceFrequency" NOT NULL,
    "dayOfMonth" INTEGER,
    "dayOfWeek" INTEGER,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "nextRunAt" TIMESTAMP(3) NOT NULL,
    "lastRunAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecurringEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentIntent" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerRef" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "status" "PaymentIntentStatus" NOT NULL DEFAULT 'PENDING',
    "qrCodePayload" TEXT,
    "qrCodeImage" TEXT,
    "playerId" TEXT,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "expiresAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "rawResponse" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentIntent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlindStructure" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlindStructure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlindLevel" (
    "id" TEXT NOT NULL,
    "structureId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "isBreak" BOOLEAN NOT NULL DEFAULT false,
    "durationMinutes" INTEGER NOT NULL,
    "smallBlind" INTEGER NOT NULL DEFAULT 0,
    "bigBlind" INTEGER NOT NULL DEFAULT 0,
    "ante" INTEGER NOT NULL DEFAULT 0,
    "bigBlindAnte" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT,

    CONSTRAINT "BlindLevel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tournament" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "coverUrl" TEXT,
    "type" "TournamentType" NOT NULL DEFAULT 'SINGLE',
    "status" "TournamentStatus" NOT NULL DEFAULT 'DRAFT',
    "blindStructureId" TEXT NOT NULL,
    "costCenterId" TEXT,
    "scheduledStart" TIMESTAMP(3) NOT NULL,
    "actualStart" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "startingStack" INTEGER NOT NULL,
    "maxPlayersPerTable" INTEGER NOT NULL DEFAULT 9,
    "maxEntries" INTEGER,
    "lateRegUntilLevel" INTEGER,
    "rebuyUntilLevel" INTEGER,
    "addonAtLevel" INTEGER,
    "guaranteedPrize" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "prizePool" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalRake" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "payoutStructureId" TEXT,
    "itmPercent" DECIMAL(5,2) NOT NULL DEFAULT 15,
    "jackpotId" TEXT,
    "currentLevelId" TEXT,
    "currentLevelIndex" INTEGER NOT NULL DEFAULT 0,
    "levelStartedAt" TIMESTAMP(3),
    "clockRemainingMs" INTEGER,
    "isClockRunning" BOOLEAN NOT NULL DEFAULT false,
    "dayNumber" INTEGER NOT NULL DEFAULT 1,
    "parentTournamentId" TEXT,
    "satelliteTargetId" TEXT,
    "ticketsAwarded" INTEGER,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Tournament_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentItem" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "kind" "TournamentItemKind" NOT NULL,
    "name" TEXT NOT NULL,
    "price" DECIMAL(14,2) NOT NULL,
    "adminFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "jackpotFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "staffFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "chips" INTEGER NOT NULL,
    "maxPerPlayer" INTEGER,
    "availableUntilLevel" INTEGER,
    "availableAtLevel" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentEntry" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "entryNumber" INTEGER NOT NULL,
    "status" "EntryStatus" NOT NULL DEFAULT 'REGISTERED',
    "currentChips" INTEGER NOT NULL DEFAULT 0,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "registeredByUserId" TEXT,
    "eliminatedAt" TIMESTAMP(3),
    "finalPosition" INTEGER,
    "prizeAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "points" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "rebuyCount" INTEGER NOT NULL DEFAULT 0,
    "addonCount" INTEGER NOT NULL DEFAULT 0,
    "ticketId" TEXT,
    "previousDayEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentPurchase" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitPrice" DECIMAL(14,2) NOT NULL,
    "unitFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalPaid" DECIMAL(14,2) NOT NULL,
    "discount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "chipsGranted" INTEGER NOT NULL DEFAULT 0,
    "paymentMethodId" TEXT NOT NULL,
    "financialTransactionId" TEXT,
    "levelIndex" INTEGER,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledAt" TIMESTAMP(3),

    CONSTRAINT "TournamentPurchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentTable" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT,
    "status" "TableStatus" NOT NULL DEFAULT 'OPEN',
    "maxSeats" INTEGER NOT NULL DEFAULT 9,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentTable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentSeat" (
    "id" TEXT NOT NULL,
    "tableId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "entryId" TEXT,
    "occupiedAt" TIMESTAMP(3),

    CONSTRAINT "TournamentSeat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Elimination" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "eliminatedByEntryId" TEXT,
    "levelIndex" INTEGER,
    "chipsAtElimination" INTEGER,
    "prizeAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "bountyAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Elimination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayoutStructure" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayoutStructure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayoutTier" (
    "id" TEXT NOT NULL,
    "structureId" TEXT NOT NULL,
    "minPlayers" INTEGER NOT NULL,
    "maxPlayers" INTEGER NOT NULL,
    "positions" JSONB NOT NULL,

    CONSTRAINT "PayoutTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentPayout" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "percent" DECIMAL(7,4) NOT NULL DEFAULT 0,
    "amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "isFixed" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "ticketTournamentId" TEXT,
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "TournamentPayout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChipCountEntry" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "chips" INTEGER NOT NULL,
    "bagNumber" TEXT,
    "notes" TEXT,
    "registeredByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChipCountEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashGameSession" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'OPEN',
    "cashRegisterSessionId" TEXT,
    "openedByUserId" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "initialChipFloat" DECIMAL(14,2) NOT NULL,
    "closedByUserId" TEXT,
    "closedAt" TIMESTAMP(3),
    "finalChipFloat" DECIMAL(14,2),
    "chipsInPlay" DECIMAL(14,2),
    "expectedCash" DECIMAL(14,2),
    "countedCash" DECIMAL(14,2),
    "difference" DECIMAL(14,2),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashGameSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashGameTable" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT,
    "status" "SessionStatus" NOT NULL DEFAULT 'OPEN',
    "gameType" "CashGameType" NOT NULL DEFAULT 'NLHE',
    "smallBlind" DECIMAL(14,2) NOT NULL,
    "bigBlind" DECIMAL(14,2) NOT NULL,
    "ante" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "straddle" BOOLEAN NOT NULL DEFAULT false,
    "minBuyIn" DECIMAL(14,2),
    "maxBuyIn" DECIMAL(14,2),
    "maxSeats" INTEGER NOT NULL DEFAULT 9,
    "rakeType" "RakeType" NOT NULL DEFAULT 'PERCENT',
    "rakePercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "rakeCap" DECIMAL(14,2),
    "timeCharge" DECIMAL(14,2),
    "timeChargeMinutes" INTEGER,
    "jackpotId" TEXT,
    "jackpotContribution" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashGameTable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashGameSeat" (
    "id" TEXT NOT NULL,
    "tableId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "playerSessionId" TEXT,

    CONSTRAINT "CashGameSeat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashGamePlayerSession" (
    "id" TEXT NOT NULL,
    "tableId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "seatNumber" INTEGER,
    "status" "PlayerSessionStatus" NOT NULL DEFAULT 'SEATED',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "totalBuyIn" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalCashOut" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "netResult" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "minutesPlayed" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashGamePlayerSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChipTransaction" (
    "id" TEXT NOT NULL,
    "playerSessionId" TEXT NOT NULL,
    "kind" "ChipTransactionKind" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "paymentMethodId" TEXT,
    "financialTransactionId" TEXT,
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChipTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerTimeLog" (
    "id" TEXT NOT NULL,
    "playerSessionId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "minutes" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PlayerTimeLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashGameWaitlistEntry" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "tableId" TEXT,
    "playerId" TEXT NOT NULL,
    "gameType" "CashGameType",
    "stakeLabel" TEXT,
    "status" "WaitlistStatus" NOT NULL DEFAULT 'WAITING',
    "position" INTEGER NOT NULL,
    "notes" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "calledAt" TIMESTAMP(3),
    "seatedAt" TIMESTAMP(3),

    CONSTRAINT "CashGameWaitlistEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarCategory" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BarCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarProduct" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "categoryId" TEXT,
    "sku" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "price" DECIMAL(14,2) NOT NULL,
    "cost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "unit" TEXT NOT NULL DEFAULT 'un',
    "trackStock" BOOLEAN NOT NULL DEFAULT true,
    "stockQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "minStock" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "BarProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "kind" "StockMovementKind" NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "unitCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "balanceAfter" DECIMAL(14,3) NOT NULL,
    "reason" TEXT,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "playerId" TEXT,
    "tableRef" TEXT,
    "status" "OrderStatus" NOT NULL DEFAULT 'OPEN',
    "subtotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "discount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "paidAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "cashRegisterSessionId" TEXT,
    "openedByUserId" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedByUserId" TEXT,
    "closedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "unitPrice" DECIMAL(14,2) NOT NULL,
    "total" DECIMAL(14,2) NOT NULL,
    "unitCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderPayment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "paymentMethodId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "financialTransactionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RankingRule" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "RankingRuleKind" NOT NULL DEFAULT 'DEFAULT_FORMULA',
    "description" TEXT NOT NULL DEFAULT '',
    "fixedTable" JSONB,
    "formula" TEXT,
    "participationPoints" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "itmOnly" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RankingRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RankingSeason" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "SeasonStatus" NOT NULL DEFAULT 'DRAFT',
    "rankingRuleId" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "prizeDescription" TEXT NOT NULL DEFAULT '',
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RankingSeason_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RankingSeasonTournament" (
    "seasonId" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "multiplier" DECIMAL(6,2) NOT NULL DEFAULT 1,

    CONSTRAINT "RankingSeasonTournament_pkey" PRIMARY KEY ("seasonId","tournamentId")
);

-- CreateTable
CREATE TABLE "RankingEntry" (
    "id" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "points" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "tournamentsPlayed" INTEGER NOT NULL DEFAULT 0,
    "itmCount" INTEGER NOT NULL DEFAULT 0,
    "bestFinish" INTEGER,
    "position" INTEGER,
    "manualAdjustment" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RankingEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SatelliteTicket" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "originTournamentId" TEXT,
    "targetTournamentId" TEXT,
    "usedInTournamentId" TEXT,
    "value" DECIMAL(14,2) NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'AVAILABLE',
    "issuedByUserId" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "usedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SatelliteTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketTransferLog" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "fromPlayerId" TEXT NOT NULL,
    "toPlayerId" TEXT NOT NULL,
    "byUserId" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketTransferLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Jackpot" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scope" "JackpotScope" NOT NULL DEFAULT 'BOTH',
    "currentAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "seedAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "contributionPerEntry" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "contributionPerHand" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "rules" JSONB NOT NULL DEFAULT '{}',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Jackpot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JackpotContribution" (
    "id" TEXT NOT NULL,
    "jackpotId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "sourceType" TEXT,
    "sourceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JackpotContribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JackpotPayout" (
    "id" TEXT NOT NULL,
    "jackpotId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "handDescription" TEXT,
    "tableRef" TEXT,
    "approvedByUserId" TEXT,
    "financialTransactionId" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JackpotPayout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Club_taxId_idx" ON "Club"("taxId");

-- CreateIndex
CREATE UNIQUE INDEX "AppSetting_clubId_key_key" ON "AppSetting"("clubId", "key");

-- CreateIndex
CREATE INDEX "AuditLog_clubId_createdAt_idx" ON "AuditLog"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- CreateIndex
CREATE INDEX "User_clubId_status_idx" ON "User"("clubId", "status");

-- CreateIndex
CREATE INDEX "User_clubId_staffRole_idx" ON "User"("clubId", "staffRole");

-- CreateIndex
CREATE UNIQUE INDEX "User_clubId_email_key" ON "User"("clubId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "User_clubId_username_key" ON "User"("clubId", "username");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");

-- CreateIndex
CREATE INDEX "Permission_module_idx" ON "Permission"("module");

-- CreateIndex
CREATE INDEX "PermissionGroup_clubId_idx" ON "PermissionGroup"("clubId");

-- CreateIndex
CREATE UNIQUE INDEX "PermissionGroup_clubId_slug_key" ON "PermissionGroup"("clubId", "slug");

-- CreateIndex
CREATE INDEX "PermissionGroupPermission_permissionId_idx" ON "PermissionGroupPermission"("permissionId");

-- CreateIndex
CREATE INDEX "UserPermissionGroup_groupId_idx" ON "UserPermissionGroup"("groupId");

-- CreateIndex
CREATE INDEX "UserPermissionOverride_userId_idx" ON "UserPermissionOverride"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPermissionOverride_userId_permissionId_key" ON "UserPermissionOverride"("userId", "permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_revokedAt_idx" ON "RefreshToken"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");

-- CreateIndex
CREATE INDEX "Player_clubId_status_idx" ON "Player"("clubId", "status");

-- CreateIndex
CREATE INDEX "Player_clubId_fullName_idx" ON "Player"("clubId", "fullName");

-- CreateIndex
CREATE INDEX "Player_clubId_birthDate_idx" ON "Player"("clubId", "birthDate");

-- CreateIndex
CREATE INDEX "Player_cpfBlindIndex_idx" ON "Player"("cpfBlindIndex");

-- CreateIndex
CREATE UNIQUE INDEX "Player_clubId_code_key" ON "Player"("clubId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Player_clubId_cpfBlindIndex_key" ON "Player"("clubId", "cpfBlindIndex");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerGroup_clubId_slug_key" ON "PlayerGroup"("clubId", "slug");

-- CreateIndex
CREATE INDEX "PlayerGroupMember_groupId_idx" ON "PlayerGroupMember"("groupId");

-- CreateIndex
CREATE INDEX "PlayerAlert_playerId_resolvedAt_idx" ON "PlayerAlert"("playerId", "resolvedAt");

-- CreateIndex
CREATE INDEX "PlayerLedgerEntry_playerId_createdAt_idx" ON "PlayerLedgerEntry"("playerId", "createdAt");

-- CreateIndex
CREATE INDEX "PlayerLedgerEntry_clubId_createdAt_idx" ON "PlayerLedgerEntry"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "PlayerLedgerEntry_referenceType_referenceId_idx" ON "PlayerLedgerEntry"("referenceType", "referenceId");

-- CreateIndex
CREATE INDEX "CashRegister_clubId_isActive_idx" ON "CashRegister"("clubId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "CashRegister_clubId_name_key" ON "CashRegister"("clubId", "name");

-- CreateIndex
CREATE INDEX "CashRegisterSession_cashRegisterId_status_idx" ON "CashRegisterSession"("cashRegisterId", "status");

-- CreateIndex
CREATE INDEX "CashRegisterSession_openedAt_idx" ON "CashRegisterSession"("openedAt");

-- CreateIndex
CREATE INDEX "PaymentMethod_clubId_isActive_idx" ON "PaymentMethod"("clubId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMethod_clubId_slug_key" ON "PaymentMethod"("clubId", "slug");

-- CreateIndex
CREATE INDEX "CostCenter_clubId_kind_idx" ON "CostCenter"("clubId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "CostCenter_clubId_code_key" ON "CostCenter"("clubId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialTransaction_reversalOfId_key" ON "FinancialTransaction"("reversalOfId");

-- CreateIndex
CREATE INDEX "FinancialTransaction_clubId_occurredAt_idx" ON "FinancialTransaction"("clubId", "occurredAt");

-- CreateIndex
CREATE INDEX "FinancialTransaction_clubId_category_occurredAt_idx" ON "FinancialTransaction"("clubId", "category", "occurredAt");

-- CreateIndex
CREATE INDEX "FinancialTransaction_cashRegisterSessionId_idx" ON "FinancialTransaction"("cashRegisterSessionId");

-- CreateIndex
CREATE INDEX "FinancialTransaction_playerId_occurredAt_idx" ON "FinancialTransaction"("playerId", "occurredAt");

-- CreateIndex
CREATE INDEX "FinancialTransaction_referenceType_referenceId_idx" ON "FinancialTransaction"("referenceType", "referenceId");

-- CreateIndex
CREATE INDEX "RecurringEntry_clubId_isActive_nextRunAt_idx" ON "RecurringEntry"("clubId", "isActive", "nextRunAt");

-- CreateIndex
CREATE INDEX "PaymentIntent_clubId_status_idx" ON "PaymentIntent"("clubId", "status");

-- CreateIndex
CREATE INDEX "PaymentIntent_referenceType_referenceId_idx" ON "PaymentIntent"("referenceType", "referenceId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentIntent_provider_providerRef_key" ON "PaymentIntent"("provider", "providerRef");

-- CreateIndex
CREATE UNIQUE INDEX "BlindStructure_clubId_name_key" ON "BlindStructure"("clubId", "name");

-- CreateIndex
CREATE INDEX "BlindLevel_structureId_idx" ON "BlindLevel"("structureId");

-- CreateIndex
CREATE UNIQUE INDEX "BlindLevel_structureId_order_key" ON "BlindLevel"("structureId", "order");

-- CreateIndex
CREATE INDEX "Tournament_clubId_status_scheduledStart_idx" ON "Tournament"("clubId", "status", "scheduledStart");

-- CreateIndex
CREATE INDEX "Tournament_clubId_scheduledStart_idx" ON "Tournament"("clubId", "scheduledStart");

-- CreateIndex
CREATE INDEX "Tournament_parentTournamentId_idx" ON "Tournament"("parentTournamentId");

-- CreateIndex
CREATE INDEX "TournamentItem_tournamentId_kind_idx" ON "TournamentItem"("tournamentId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentEntry_ticketId_key" ON "TournamentEntry"("ticketId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentEntry_previousDayEntryId_key" ON "TournamentEntry"("previousDayEntryId");

-- CreateIndex
CREATE INDEX "TournamentEntry_tournamentId_status_idx" ON "TournamentEntry"("tournamentId", "status");

-- CreateIndex
CREATE INDEX "TournamentEntry_playerId_idx" ON "TournamentEntry"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentEntry_tournamentId_entryNumber_key" ON "TournamentEntry"("tournamentId", "entryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentPurchase_financialTransactionId_key" ON "TournamentPurchase"("financialTransactionId");

-- CreateIndex
CREATE INDEX "TournamentPurchase_entryId_idx" ON "TournamentPurchase"("entryId");

-- CreateIndex
CREATE INDEX "TournamentPurchase_itemId_idx" ON "TournamentPurchase"("itemId");

-- CreateIndex
CREATE INDEX "TournamentTable_tournamentId_status_idx" ON "TournamentTable"("tournamentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentTable_tournamentId_number_key" ON "TournamentTable"("tournamentId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentSeat_entryId_key" ON "TournamentSeat"("entryId");

-- CreateIndex
CREATE INDEX "TournamentSeat_tableId_idx" ON "TournamentSeat"("tableId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentSeat_tableId_number_key" ON "TournamentSeat"("tableId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Elimination_entryId_key" ON "Elimination"("entryId");

-- CreateIndex
CREATE INDEX "Elimination_tournamentId_idx" ON "Elimination"("tournamentId");

-- CreateIndex
CREATE UNIQUE INDEX "Elimination_tournamentId_position_key" ON "Elimination"("tournamentId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PayoutStructure_clubId_name_key" ON "PayoutStructure"("clubId", "name");

-- CreateIndex
CREATE INDEX "PayoutTier_structureId_idx" ON "PayoutTier"("structureId");

-- CreateIndex
CREATE UNIQUE INDEX "PayoutTier_structureId_minPlayers_maxPlayers_key" ON "PayoutTier"("structureId", "minPlayers", "maxPlayers");

-- CreateIndex
CREATE INDEX "TournamentPayout_tournamentId_idx" ON "TournamentPayout"("tournamentId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentPayout_tournamentId_position_key" ON "TournamentPayout"("tournamentId", "position");

-- CreateIndex
CREATE INDEX "ChipCountEntry_tournamentId_dayNumber_idx" ON "ChipCountEntry"("tournamentId", "dayNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ChipCountEntry_entryId_dayNumber_key" ON "ChipCountEntry"("entryId", "dayNumber");

-- CreateIndex
CREATE INDEX "CashGameSession_clubId_status_idx" ON "CashGameSession"("clubId", "status");

-- CreateIndex
CREATE INDEX "CashGameTable_sessionId_status_idx" ON "CashGameTable"("sessionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CashGameTable_sessionId_number_key" ON "CashGameTable"("sessionId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "CashGameSeat_playerSessionId_key" ON "CashGameSeat"("playerSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "CashGameSeat_tableId_number_key" ON "CashGameSeat"("tableId", "number");

-- CreateIndex
CREATE INDEX "CashGamePlayerSession_tableId_status_idx" ON "CashGamePlayerSession"("tableId", "status");

-- CreateIndex
CREATE INDEX "CashGamePlayerSession_playerId_joinedAt_idx" ON "CashGamePlayerSession"("playerId", "joinedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChipTransaction_financialTransactionId_key" ON "ChipTransaction"("financialTransactionId");

-- CreateIndex
CREATE INDEX "ChipTransaction_playerSessionId_createdAt_idx" ON "ChipTransaction"("playerSessionId", "createdAt");

-- CreateIndex
CREATE INDEX "PlayerTimeLog_playerSessionId_idx" ON "PlayerTimeLog"("playerSessionId");

-- CreateIndex
CREATE INDEX "CashGameWaitlistEntry_sessionId_status_position_idx" ON "CashGameWaitlistEntry"("sessionId", "status", "position");

-- CreateIndex
CREATE UNIQUE INDEX "BarCategory_clubId_name_key" ON "BarCategory"("clubId", "name");

-- CreateIndex
CREATE INDEX "BarProduct_clubId_isActive_idx" ON "BarProduct"("clubId", "isActive");

-- CreateIndex
CREATE INDEX "BarProduct_categoryId_idx" ON "BarProduct"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "BarProduct_clubId_sku_key" ON "BarProduct"("clubId", "sku");

-- CreateIndex
CREATE INDEX "StockMovement_productId_createdAt_idx" ON "StockMovement"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_referenceType_referenceId_idx" ON "StockMovement"("referenceType", "referenceId");

-- CreateIndex
CREATE INDEX "Order_clubId_status_idx" ON "Order"("clubId", "status");

-- CreateIndex
CREATE INDEX "Order_playerId_openedAt_idx" ON "Order"("playerId", "openedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Order_clubId_number_key" ON "Order"("clubId", "number");

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- CreateIndex
CREATE INDEX "OrderItem_productId_idx" ON "OrderItem"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "OrderPayment_financialTransactionId_key" ON "OrderPayment"("financialTransactionId");

-- CreateIndex
CREATE INDEX "OrderPayment_orderId_idx" ON "OrderPayment"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "RankingRule_clubId_name_key" ON "RankingRule"("clubId", "name");

-- CreateIndex
CREATE INDEX "RankingSeason_clubId_status_idx" ON "RankingSeason"("clubId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "RankingSeason_clubId_name_key" ON "RankingSeason"("clubId", "name");

-- CreateIndex
CREATE INDEX "RankingSeasonTournament_tournamentId_idx" ON "RankingSeasonTournament"("tournamentId");

-- CreateIndex
CREATE INDEX "RankingEntry_seasonId_points_idx" ON "RankingEntry"("seasonId", "points");

-- CreateIndex
CREATE UNIQUE INDEX "RankingEntry_seasonId_playerId_key" ON "RankingEntry"("seasonId", "playerId");

-- CreateIndex
CREATE INDEX "SatelliteTicket_playerId_status_idx" ON "SatelliteTicket"("playerId", "status");

-- CreateIndex
CREATE INDEX "SatelliteTicket_clubId_status_idx" ON "SatelliteTicket"("clubId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SatelliteTicket_clubId_code_key" ON "SatelliteTicket"("clubId", "code");

-- CreateIndex
CREATE INDEX "TicketTransferLog_ticketId_createdAt_idx" ON "TicketTransferLog"("ticketId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Jackpot_clubId_name_key" ON "Jackpot"("clubId", "name");

-- CreateIndex
CREATE INDEX "JackpotContribution_jackpotId_createdAt_idx" ON "JackpotContribution"("jackpotId", "createdAt");

-- CreateIndex
CREATE INDEX "JackpotContribution_sourceType_sourceId_idx" ON "JackpotContribution"("sourceType", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "JackpotPayout_financialTransactionId_key" ON "JackpotPayout"("financialTransactionId");

-- CreateIndex
CREATE INDEX "JackpotPayout_jackpotId_paidAt_idx" ON "JackpotPayout"("jackpotId", "paidAt");

-- CreateIndex
CREATE INDEX "JackpotPayout_playerId_idx" ON "JackpotPayout"("playerId");

-- AddForeignKey
ALTER TABLE "AppSetting" ADD CONSTRAINT "AppSetting_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PermissionGroup" ADD CONSTRAINT "PermissionGroup_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PermissionGroupPermission" ADD CONSTRAINT "PermissionGroupPermission_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "PermissionGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PermissionGroupPermission" ADD CONSTRAINT "PermissionGroupPermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionGroup" ADD CONSTRAINT "UserPermissionGroup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionGroup" ADD CONSTRAINT "UserPermissionGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "PermissionGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionOverride" ADD CONSTRAINT "UserPermissionOverride_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionOverride" ADD CONSTRAINT "UserPermissionOverride_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerGroup" ADD CONSTRAINT "PlayerGroup_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerGroupMember" ADD CONSTRAINT "PlayerGroupMember_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerGroupMember" ADD CONSTRAINT "PlayerGroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "PlayerGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerAlert" ADD CONSTRAINT "PlayerAlert_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerAlert" ADD CONSTRAINT "PlayerAlert_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerAlert" ADD CONSTRAINT "PlayerAlert_resolvedByUserId_fkey" FOREIGN KEY ("resolvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerLedgerEntry" ADD CONSTRAINT "PlayerLedgerEntry_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerLedgerEntry" ADD CONSTRAINT "PlayerLedgerEntry_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerLedgerEntry" ADD CONSTRAINT "PlayerLedgerEntry_financialTransactionId_fkey" FOREIGN KEY ("financialTransactionId") REFERENCES "FinancialTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerLedgerEntry" ADD CONSTRAINT "PlayerLedgerEntry_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashRegister" ADD CONSTRAINT "CashRegister_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashRegisterSession" ADD CONSTRAINT "CashRegisterSession_cashRegisterId_fkey" FOREIGN KEY ("cashRegisterId") REFERENCES "CashRegister"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashRegisterSession" ADD CONSTRAINT "CashRegisterSession_openedByUserId_fkey" FOREIGN KEY ("openedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashRegisterSession" ADD CONSTRAINT "CashRegisterSession_closedByUserId_fkey" FOREIGN KEY ("closedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentMethod" ADD CONSTRAINT "PaymentMethod_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostCenter" ADD CONSTRAINT "CostCenter_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostCenter" ADD CONSTRAINT "CostCenter_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "CostCenter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_cashRegisterSessionId_fkey" FOREIGN KEY ("cashRegisterSessionId") REFERENCES "CashRegisterSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_costCenterId_fkey" FOREIGN KEY ("costCenterId") REFERENCES "CostCenter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_paymentIntentId_fkey" FOREIGN KEY ("paymentIntentId") REFERENCES "PaymentIntent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_cancelledByUserId_fkey" FOREIGN KEY ("cancelledByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_reversalOfId_fkey" FOREIGN KEY ("reversalOfId") REFERENCES "FinancialTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringEntry" ADD CONSTRAINT "RecurringEntry_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringEntry" ADD CONSTRAINT "RecurringEntry_costCenterId_fkey" FOREIGN KEY ("costCenterId") REFERENCES "CostCenter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringEntry" ADD CONSTRAINT "RecurringEntry_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlindStructure" ADD CONSTRAINT "BlindStructure_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlindLevel" ADD CONSTRAINT "BlindLevel_structureId_fkey" FOREIGN KEY ("structureId") REFERENCES "BlindStructure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_blindStructureId_fkey" FOREIGN KEY ("blindStructureId") REFERENCES "BlindStructure"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_payoutStructureId_fkey" FOREIGN KEY ("payoutStructureId") REFERENCES "PayoutStructure"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_costCenterId_fkey" FOREIGN KEY ("costCenterId") REFERENCES "CostCenter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_currentLevelId_fkey" FOREIGN KEY ("currentLevelId") REFERENCES "BlindLevel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_jackpotId_fkey" FOREIGN KEY ("jackpotId") REFERENCES "Jackpot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_parentTournamentId_fkey" FOREIGN KEY ("parentTournamentId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_satelliteTargetId_fkey" FOREIGN KEY ("satelliteTargetId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentItem" ADD CONSTRAINT "TournamentItem_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentEntry" ADD CONSTRAINT "TournamentEntry_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentEntry" ADD CONSTRAINT "TournamentEntry_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentEntry" ADD CONSTRAINT "TournamentEntry_registeredByUserId_fkey" FOREIGN KEY ("registeredByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentEntry" ADD CONSTRAINT "TournamentEntry_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SatelliteTicket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentEntry" ADD CONSTRAINT "TournamentEntry_previousDayEntryId_fkey" FOREIGN KEY ("previousDayEntryId") REFERENCES "TournamentEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentPurchase" ADD CONSTRAINT "TournamentPurchase_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "TournamentEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentPurchase" ADD CONSTRAINT "TournamentPurchase_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "TournamentItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentPurchase" ADD CONSTRAINT "TournamentPurchase_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentPurchase" ADD CONSTRAINT "TournamentPurchase_financialTransactionId_fkey" FOREIGN KEY ("financialTransactionId") REFERENCES "FinancialTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentPurchase" ADD CONSTRAINT "TournamentPurchase_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentTable" ADD CONSTRAINT "TournamentTable_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentSeat" ADD CONSTRAINT "TournamentSeat_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "TournamentTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentSeat" ADD CONSTRAINT "TournamentSeat_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "TournamentEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Elimination" ADD CONSTRAINT "Elimination_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Elimination" ADD CONSTRAINT "Elimination_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "TournamentEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Elimination" ADD CONSTRAINT "Elimination_eliminatedByEntryId_fkey" FOREIGN KEY ("eliminatedByEntryId") REFERENCES "TournamentEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Elimination" ADD CONSTRAINT "Elimination_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayoutStructure" ADD CONSTRAINT "PayoutStructure_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayoutTier" ADD CONSTRAINT "PayoutTier_structureId_fkey" FOREIGN KEY ("structureId") REFERENCES "PayoutStructure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentPayout" ADD CONSTRAINT "TournamentPayout_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChipCountEntry" ADD CONSTRAINT "ChipCountEntry_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChipCountEntry" ADD CONSTRAINT "ChipCountEntry_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "TournamentEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChipCountEntry" ADD CONSTRAINT "ChipCountEntry_registeredByUserId_fkey" FOREIGN KEY ("registeredByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameSession" ADD CONSTRAINT "CashGameSession_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameSession" ADD CONSTRAINT "CashGameSession_cashRegisterSessionId_fkey" FOREIGN KEY ("cashRegisterSessionId") REFERENCES "CashRegisterSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameSession" ADD CONSTRAINT "CashGameSession_openedByUserId_fkey" FOREIGN KEY ("openedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameSession" ADD CONSTRAINT "CashGameSession_closedByUserId_fkey" FOREIGN KEY ("closedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameTable" ADD CONSTRAINT "CashGameTable_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "CashGameSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameTable" ADD CONSTRAINT "CashGameTable_jackpotId_fkey" FOREIGN KEY ("jackpotId") REFERENCES "Jackpot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameSeat" ADD CONSTRAINT "CashGameSeat_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "CashGameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameSeat" ADD CONSTRAINT "CashGameSeat_playerSessionId_fkey" FOREIGN KEY ("playerSessionId") REFERENCES "CashGamePlayerSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGamePlayerSession" ADD CONSTRAINT "CashGamePlayerSession_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "CashGameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGamePlayerSession" ADD CONSTRAINT "CashGamePlayerSession_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChipTransaction" ADD CONSTRAINT "ChipTransaction_playerSessionId_fkey" FOREIGN KEY ("playerSessionId") REFERENCES "CashGamePlayerSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChipTransaction" ADD CONSTRAINT "ChipTransaction_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChipTransaction" ADD CONSTRAINT "ChipTransaction_financialTransactionId_fkey" FOREIGN KEY ("financialTransactionId") REFERENCES "FinancialTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChipTransaction" ADD CONSTRAINT "ChipTransaction_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerTimeLog" ADD CONSTRAINT "PlayerTimeLog_playerSessionId_fkey" FOREIGN KEY ("playerSessionId") REFERENCES "CashGamePlayerSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameWaitlistEntry" ADD CONSTRAINT "CashGameWaitlistEntry_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "CashGameSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameWaitlistEntry" ADD CONSTRAINT "CashGameWaitlistEntry_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "CashGameTable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashGameWaitlistEntry" ADD CONSTRAINT "CashGameWaitlistEntry_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarCategory" ADD CONSTRAINT "BarCategory_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarProduct" ADD CONSTRAINT "BarProduct_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarProduct" ADD CONSTRAINT "BarProduct_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "BarCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BarProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_cashRegisterSessionId_fkey" FOREIGN KEY ("cashRegisterSessionId") REFERENCES "CashRegisterSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_openedByUserId_fkey" FOREIGN KEY ("openedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_closedByUserId_fkey" FOREIGN KEY ("closedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BarProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderPayment" ADD CONSTRAINT "OrderPayment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderPayment" ADD CONSTRAINT "OrderPayment_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderPayment" ADD CONSTRAINT "OrderPayment_financialTransactionId_fkey" FOREIGN KEY ("financialTransactionId") REFERENCES "FinancialTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankingRule" ADD CONSTRAINT "RankingRule_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankingSeason" ADD CONSTRAINT "RankingSeason_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankingSeason" ADD CONSTRAINT "RankingSeason_rankingRuleId_fkey" FOREIGN KEY ("rankingRuleId") REFERENCES "RankingRule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankingSeasonTournament" ADD CONSTRAINT "RankingSeasonTournament_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "RankingSeason"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankingSeasonTournament" ADD CONSTRAINT "RankingSeasonTournament_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankingEntry" ADD CONSTRAINT "RankingEntry_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "RankingSeason"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankingEntry" ADD CONSTRAINT "RankingEntry_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatelliteTicket" ADD CONSTRAINT "SatelliteTicket_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatelliteTicket" ADD CONSTRAINT "SatelliteTicket_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatelliteTicket" ADD CONSTRAINT "SatelliteTicket_originTournamentId_fkey" FOREIGN KEY ("originTournamentId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatelliteTicket" ADD CONSTRAINT "SatelliteTicket_targetTournamentId_fkey" FOREIGN KEY ("targetTournamentId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatelliteTicket" ADD CONSTRAINT "SatelliteTicket_usedInTournamentId_fkey" FOREIGN KEY ("usedInTournamentId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatelliteTicket" ADD CONSTRAINT "SatelliteTicket_issuedByUserId_fkey" FOREIGN KEY ("issuedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketTransferLog" ADD CONSTRAINT "TicketTransferLog_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SatelliteTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketTransferLog" ADD CONSTRAINT "TicketTransferLog_fromPlayerId_fkey" FOREIGN KEY ("fromPlayerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketTransferLog" ADD CONSTRAINT "TicketTransferLog_toPlayerId_fkey" FOREIGN KEY ("toPlayerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketTransferLog" ADD CONSTRAINT "TicketTransferLog_byUserId_fkey" FOREIGN KEY ("byUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Jackpot" ADD CONSTRAINT "Jackpot_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JackpotContribution" ADD CONSTRAINT "JackpotContribution_jackpotId_fkey" FOREIGN KEY ("jackpotId") REFERENCES "Jackpot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JackpotPayout" ADD CONSTRAINT "JackpotPayout_jackpotId_fkey" FOREIGN KEY ("jackpotId") REFERENCES "Jackpot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JackpotPayout" ADD CONSTRAINT "JackpotPayout_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JackpotPayout" ADD CONSTRAINT "JackpotPayout_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JackpotPayout" ADD CONSTRAINT "JackpotPayout_financialTransactionId_fkey" FOREIGN KEY ("financialTransactionId") REFERENCES "FinancialTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

