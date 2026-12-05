const REQUIRED_AUTH_ENVIRONMENT_VARIABLES = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
] as const;

type AuthEnvironmentVariable =
  (typeof REQUIRED_AUTH_ENVIRONMENT_VARIABLES)[number];

type AuthEnvironmentSource = Partial<
  Record<AuthEnvironmentVariable, string | undefined>
>;

export interface AuthEnvironment {
  googleClientId: string;
  googleClientSecret: string;
  betterAuthSecret: string;
  betterAuthUrl: string;
}

export function readAuthEnvironment(
  environment: AuthEnvironmentSource = process.env as AuthEnvironmentSource,
): AuthEnvironment {
  const missingVariables = REQUIRED_AUTH_ENVIRONMENT_VARIABLES.filter(
    (name) => !environment[name]?.trim(),
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required authentication environment variables: ${missingVariables.join(", ")}`,
    );
  }

  const getValue = (name: AuthEnvironmentVariable) => environment[name]!.trim();
  const betterAuthSecret = getValue("BETTER_AUTH_SECRET");

  if (betterAuthSecret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
  }

  const configuredUrl = getValue("BETTER_AUTH_URL");
  let betterAuthUrl: URL;

  try {
    betterAuthUrl = new URL(configuredUrl);
  } catch {
    throw new Error("BETTER_AUTH_URL must be a valid absolute URL.");
  }

  if (!["http:", "https:"].includes(betterAuthUrl.protocol)) {
    throw new Error("BETTER_AUTH_URL must use the http or https protocol.");
  }

  if (
    betterAuthUrl.username ||
    betterAuthUrl.password ||
    betterAuthUrl.pathname !== "/" ||
    betterAuthUrl.search ||
    betterAuthUrl.hash
  ) {
    throw new Error(
      "BETTER_AUTH_URL must contain only the application origin, without credentials, a path, query, or fragment.",
    );
  }

  return {
    googleClientId: getValue("GOOGLE_CLIENT_ID"),
    googleClientSecret: getValue("GOOGLE_CLIENT_SECRET"),
    betterAuthSecret,
    betterAuthUrl: betterAuthUrl.origin,
  };
}
