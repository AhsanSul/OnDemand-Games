import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { headers } from "next/headers";
import { getEnv } from "@/lib/cloudflare";

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export class AccessConfigurationError extends Error {}

export async function isAccessAuthorized(): Promise<boolean> {
  const env = await getEnv();
  const teamDomain = env.CF_ACCESS_TEAM_DOMAIN?.trim();
  const audience = env.CF_ACCESS_AUD?.trim();

  if (!teamDomain || !audience) {
    throw new AccessConfigurationError("Cloudflare Access is not configured for admin routes.");
  }

  const teamUrl = new URL(teamDomain.startsWith("https://") ? teamDomain : `https://${teamDomain}`);
  const issuer = teamUrl.origin;
  const jwksUrl = new URL("/cdn-cgi/access/certs", issuer);
  let jwks = keySets.get(jwksUrl.href);

  if (!jwks) {
    jwks = createRemoteJWKSet(jwksUrl);
    keySets.set(jwksUrl.href, jwks);
  }

  const token = (await headers()).get("cf-access-jwt-assertion");
  if (!token) {
    return false;
  }

  try {
    await jwtVerify(token, jwks, { issuer, audience });
    return true;
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return false;
    }
    throw error;
  }
}
