import { Router } from "express";
import { oAuthService } from "@repo/trpc/server/services";
import { oAuthServerService } from "@repo/services/mcp-oauth";
import type { Request, Response } from "express";
import {
  generateAccessToken,
  generateRefreshToken,
} from "@repo/trpc/server/utils/jwt";
import { env } from "./env";
import logger from "@repo/logger/logger";
const authRouter = Router();

interface McpAuthState {
  clientId?: string;
  redirectUri?: string;
  codeChallenge?: string;
  codeChallengeMethod?: string;
  mcpState?: string;
  scope?: string;
}

function parseMcpState(rawState?: string): McpAuthState {
  if (!rawState) return {};
  try {
    return JSON.parse(Buffer.from(rawState, "base64url").toString("utf-8"));
  } catch (err) {
    logger.warn("Failed to parse Google OAuth MCP state:", err);
    return {};
  }
}

function buildMcpRedirectUrl(
  baseUri: string,
  params: Record<string, string | undefined>,
): string {
  const url = new URL(baseUri);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  return url.toString();
}

// login/signup
authRouter.get("/google", async (req: Request, res: Response) => {
  const {
    returnTo,
    client_id,
    redirect_uri,
    code_challenge,
    code_challenge_method,
    state,
    scope,
  } = req.query;

  const isProduction = process.env.NODE_ENV === "production";

  if (typeof client_id === "string" && typeof redirect_uri === "string") {
    try {
      const validated = await oAuthServerService.validateAuthorizeRequest({
        response_type: "code",
        client_id,
        redirect_uri,
        code_challenge:
          typeof code_challenge === "string" ? code_challenge : "",
        code_challenge_method:
          code_challenge_method === "S256" ? "S256" : "S256",
        state: typeof state === "string" ? state : undefined,
        scope:
          typeof scope === "string" && scope
            ? scope
            : "mcp:tools mcp:resources mcp:prompts",
      });

      const statePayload: McpAuthState = {
        clientId: validated.client_id,
        redirectUri: validated.redirect_uri,
        codeChallenge: validated.code_challenge,
        codeChallengeMethod: validated.code_challenge_method,
        mcpState: validated.state,
        scope: validated.scope,
      };

      const serializedState = Buffer.from(
        JSON.stringify(statePayload),
      ).toString("base64url");

      res.cookie("oauth_mcp_state", serializedState, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? ("none" as const) : ("lax" as const),
        maxAge: 10 * 60 * 1000,
        path: "/",
      });

      return res.redirect(
        oAuthService.getGoogleAuthUrl({ state: serializedState }),
      );
    } catch (err: any) {
      logger.warn("Invalid MCP Google OAuth request:", err?.message || err);
      return res
        .status(400)
        .json({ error: "invalid_request", error_description: err?.message });
    }
  }

  if (returnTo && typeof returnTo === "string" && returnTo.startsWith("/")) {
    res.cookie("loginReturnTo", returnTo, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? ("none" as const) : ("lax" as const),
      maxAge: 5 * 60 * 1000,
      path: "/",
    });
  }
  return res.redirect(oAuthService.getGoogleAuthUrl());
});

authRouter.get("/google/callback", async (req: Request, res: Response) => {
  const { code, error, state: stateQuery } = req.query;
  const isProduction = process.env.NODE_ENV === "production";

  const stateCookie = req.cookies?.oauth_mcp_state;
  if (stateCookie) {
    res.clearCookie("oauth_mcp_state", {
      path: "/",
      secure: isProduction,
      sameSite: isProduction ? ("none" as const) : ("lax" as const),
    });
  }

  const rawState =
    typeof stateQuery === "string" && stateQuery
      ? stateQuery
      : typeof stateCookie === "string"
        ? stateCookie
        : undefined;
  const stateData = parseMcpState(rawState);

  let validatedMcp: Awaited<
    ReturnType<typeof oAuthServerService.validateAuthorizeRequest>
  > | null = null;
  if (stateData.clientId && stateData.redirectUri) {
    try {
      validatedMcp = await oAuthServerService.validateAuthorizeRequest({
        response_type: "code",
        client_id: stateData.clientId,
        redirect_uri: stateData.redirectUri,
        code_challenge: stateData.codeChallenge || "",
        code_challenge_method:
          stateData.codeChallengeMethod === "S256" ? "S256" : "S256",
        state: stateData.mcpState,
        scope: stateData.scope || "mcp:tools mcp:resources mcp:prompts",
      });
    } catch (err: any) {
      logger.warn("Invalid MCP state in Google callback:", err?.message || err);
      return res
        .status(400)
        .json({ error: "invalid_request", error_description: err?.message });
    }
  }

  const returnTo = req.cookies?.loginReturnTo;
  res.clearCookie("loginReturnTo", {
    path: "/",
    secure: isProduction,
    sameSite: isProduction ? ("none" as const) : ("lax" as const),
  });
  const basePath =
    typeof returnTo === "string" && returnTo.startsWith("/") && returnTo !== "/"
      ? returnTo
      : "";

  if (error || !code) {
    if (validatedMcp) {
      return res.redirect(
        buildMcpRedirectUrl(validatedMcp.redirect_uri, {
          error: "access_denied",
          state: validatedMcp.state,
        }),
      );
    }
    const redirectUrl = new URL(`${env.CLIENT_URL}/login`);
    redirectUrl.searchParams.set("error", "oauth_cancelled");
    if (basePath) redirectUrl.searchParams.set("returnTo", basePath);
    return res.redirect(redirectUrl.toString());
  }

  try {
    const { access_token, refresh_token } =
      await oAuthService.exchangeCodeForTokens({ code: code as string });

    const googleUser = await oAuthService.getGoogleUserInfo({
      accessToken: access_token,
    });

    if (!googleUser.email_verified) {
      if (validatedMcp) {
        return res.redirect(
          buildMcpRedirectUrl(validatedMcp.redirect_uri, {
            error: "email_not_verified",
            state: validatedMcp.state,
          }),
        );
      }
      return res.redirect(`${env.CLIENT_URL}/login?error=email_not_verified`);
    }

    const { userId, isNewUser } = await oAuthService.findOrCreateUser({
      googleUser,
      refreshToken: refresh_token,
    });

    const refreshToken = generateRefreshToken(userId);
    const accessToken = generateAccessToken(userId);
    await oAuthService.updateUserTokens(userId, accessToken, refreshToken);

    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? ("none" as const) : ("lax" as const),
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    };
    res.cookie("refreshToken", refreshToken, cookieOptions);
    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });

    if (validatedMcp) {
      const authCode = await oAuthServerService.createAuthorizationCode({
        clientId: validatedMcp.client_id,
        userId,
        redirectUri: validatedMcp.redirect_uri,
        codeChallenge: validatedMcp.code_challenge,
        codeChallengeMethod: validatedMcp.code_challenge_method,
        scope: validatedMcp.scope,
      });

      return res.redirect(
        buildMcpRedirectUrl(validatedMcp.redirect_uri, {
          code: authCode,
          state: validatedMcp.state,
        }),
      );
    }

    if (isNewUser) {
      const redirectUrl = new URL(`${env.CLIENT_URL}/username`);
      if (basePath) redirectUrl.searchParams.set("returnTo", basePath);
      return res.redirect(redirectUrl.toString());
    }
    return res.redirect(`${env.CLIENT_URL}${basePath}`);
  } catch (err) {
    logger.error("Google OAuth error:", err);
    if (validatedMcp) {
      return res.redirect(
        buildMcpRedirectUrl(validatedMcp.redirect_uri, {
          error: "server_error",
          state: validatedMcp.state,
        }),
      );
    }
    const redirectUrl = new URL(`${env.CLIENT_URL}/login`);
    redirectUrl.searchParams.set("error", "server_error");
    if (basePath) redirectUrl.searchParams.set("returnTo", basePath);
    return res.redirect(redirectUrl.toString());
  }
});

export default authRouter;
