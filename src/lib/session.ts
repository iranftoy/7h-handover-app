import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "7h_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 天

export type SessionRole = "MEMBER" | "ADMIN";

export type SessionPayload = {
  sub: string;
  name: string;
  role: SessionRole;
};

function getSecret() {
  const raw = process.env.AUTH_SECRET;
  if (!raw || raw.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET 未配置或过短，请设置至少 32 位随机字符串");
    }
    return new TextEncoder().encode("dev-only-insecure-secret-please-change");
  }
  return new TextEncoder().encode(raw);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ name: payload.name, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_MAX_AGE)
    .sign(getSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.role !== "string") return null;
    return {
      sub: payload.sub,
      name: typeof payload.name === "string" ? payload.name : "",
      role: payload.role === "ADMIN" ? "ADMIN" : "MEMBER",
    };
  } catch {
    return null;
  }
}
