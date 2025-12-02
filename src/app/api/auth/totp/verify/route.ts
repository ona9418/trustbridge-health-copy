import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyJWT, generateJWT, verifyTotpCode } from "@/lib/auth";
import { TotpVerifySchema } from "@/lib/validations/auth";
import { AuditLogger } from "@/lib/audit";
import {
  twoFactorLimiter,
  handleFailedLogin,
  handleSuccessfulLogin,
  getClientIP,
  getUserAgent,
} from "@/lib/rateLimit";
// src/app/api/auth/totp/verify/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth';
import { verifyTotpCode } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AuditLogger } from '@/lib/audit';
import { getClientIP, getUserAgent } from '@/lib/rateLimit';
import { TotpVerifySchema } from '@/lib/validations/auth';

export async function POST(req: Request) {
  try {
    const ip = getClientIP(req);
    const userAgent = getUserAgent(req);

    if (!userAgent) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const validated = TotpVerifySchema.parse(body);

    // Get user with TOTP secret
    const dbUser = await prisma.user.findUnique({
      where: { id: userAgent.id },
      select: { totpSecret: true },
    });

    if (!dbUser?.totpSecret) {
      return NextResponse.json(
        { error: '2FA not enrolled' },
        { status: 400 }
      );
    }

    const { totpCode } = parsed.data;

    // Get temp token from Authorization header or cookie
    let tempToken = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!tempToken) {
      const cookieStore = await cookies();
      tempToken = cookieStore.get("token")?.value;
    }

    if (!tempToken) {
      return NextResponse.json({ error: "No authentication token provided" }, { status: 401 });
    }

    // Verify temp token
    let payload;
    try {
      payload = verifyJWT(tempToken);
      payload = verifyJWT(tempToken);
    } catch (error) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
    }

    if (!payload || typeof payload == 'string') {
      return NextResponse.json({ error: "Invalid token payload" }, { status: 401 });
    }

    // Check if 2FA is already verified
    if (payload.twoFactorVerified) {
      return NextResponse.json({ error: "2FA already verified" }, { status: 400 });
    }

    // Enable 2FA
    await prisma.user.update({
      where: { id: userAgent.id },
      data: {
        twoFactorEnabled: true,
      },
    });

    if (!userAgent) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!userAgent.twoFactorEnabled || !userAgent.totpSecret) {
      return NextResponse.json({ error: "2FA not enabled for this user" }, { status: 400 });
    }

    let isValidCode = false;
    let usedBackupCode = false;

    // First try TOTP verification
    if (verifyTotpCode(userAgent.totpSecret, totpCode)) {
      isValidCode = true;
    } else {
      // Try backup codes
      const backupCodeIndex = user.backupCodes.indexOf(totpCode.toUpperCase());
      if (backupCodeIndex !== -1) {
        isValidCode = true;
        usedBackupCode = true;

        // Remove used backup code
        const updatedBackupCodes = userAgent.backupCodes.filter((_, index) => index !== backupCodeIndex);
        await prisma.user.update({
          where: { id: userAgent.id },
          data: { backupCodes: updatedBackupCodes },
        });
      }
    }

    if (!isValidCode) {
      await handleFailedLogin(userAgent.id, ip, userAgent);
      await AuditLogger.logTwoFactorVerify(userAgent.id, false, ip, userAgent);
      return NextResponse.json({ error: "Invalid 2FA code" }, { status: 401 });
    }

    // Successful 2FA verification
    await handleSuccessfulLogin(userAgent.id);
    await AuditLogger.logTwoFactorVerify(userAgent.id, true, ip, userAgent);

    // Generate new token with 2FA verified
    const newToken = generateJWT(userAgent, true);

    const isProd = process.env.NODE_ENV === "production";
    const cookieStore = await cookies();
    cookieStore.set("token", newToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return NextResponse.json({
      success: true,
      message: 'Two-factor authentication enabled successfully',
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('TOTP verify error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify 2FA' },
      { status: 500 }
    );
  }
}



