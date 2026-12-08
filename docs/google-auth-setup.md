# Google authentication setup

The application uses Better Auth with Google OAuth for authentication. It asks
Google only for the basic OpenID Connect identity scopes: `openid`, `email`, and
`profile`.

## Environment variables

Set these values in `.env.local` for local development and in the deployment
environment for production:

```env
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
BETTER_AUTH_SECRET=a-high-entropy-secret-at-least-32-characters-long
BETTER_AUTH_URL=http://localhost:3000
```

`BETTER_AUTH_URL` must be the public application origin, without `/api/auth` or
another path. Use the production origin in production, such as
`https://journal.example.com`.

The client ID, client secret, and Better Auth secret are server-side values. Do
not prefix them with `NEXT_PUBLIC_` or expose them to browser code.

## Google Cloud Console

1. Open Google Cloud Console and select or create the application project.
2. Configure the Google Auth Platform consent screen.
3. Create an OAuth client with application type **Web application**.
4. Add the application origins under **Authorized JavaScript origins**.
5. Add the exact callback URLs under **Authorized redirect URIs**.
6. Copy the generated client ID and client secret into the server environment.

For local development, configure:

```text
Authorized JavaScript origin: http://localhost:3000
Authorized redirect URI:      http://localhost:3000/api/auth/callback/google
```

For production, replace the example origin with the real HTTPS domain. This
project's production values are:

```env
BETTER_AUTH_URL=https://www.mindnest.me
```

```text
Authorized JavaScript origin: https://www.mindnest.me
Authorized redirect URI:      https://www.mindnest.me/api/auth/callback/google
```

`https://mindnest.me` redirects to `https://www.mindnest.me`, so `www` is the
canonical origin and the one Google should send the callback to. If the apex
domain is ever served directly, register its redirect URI as well:

```text
Authorized JavaScript origin: https://mindnest.me
Authorized redirect URI:      https://mindnest.me/api/auth/callback/google
```

Google matches redirect URIs exactly. Do not add a trailing slash to the
callback URL. Each deployed domain that supports login needs its own origin and
redirect URI entry.

## References

- [Better Auth Google provider](https://better-auth.com/docs/authentication/google)
- [Better Auth installation](https://better-auth.com/docs/installation)
- [Google OpenID Connect reference](https://developers.google.com/identity/openid-connect/reference)
- [Google OAuth 2.0 web-server applications](https://developers.google.com/identity/protocols/oauth2/web-server)
