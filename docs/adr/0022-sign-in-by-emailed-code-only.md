# ADR-0022 — Sign in by emailed code only, in place

**Status:** Accepted (not yet built)
**Date:** 2026-12-07

## Context

Cloud Ledgers (ADR-0021) need accounts. They are invite-only, for the owner's friends,
and must work from iPad Safari, from an iPad Home Screen web app, and from the desktop
app's webview. The server already sends email through Resend (issue #246). Desktop's
Spotify sign-in goes out to the system browser and back through a local port, because
Spotify owns its own sign-in page.

## Decision

A GM signs in with a **six-digit code emailed to them**, typed into the page or form
they are already on. There are no passwords and no passkeys. The desktop app signs in
with its own form; it doesn't hand off to the system browser. An account is created only
by accepting an invite. The owner's own account is created by the server from an owner
email in its configuration.

- **In the browser**, a sign-in is an HTTP-only, first-party session cookie.
- **On desktop**, the webview can't send that cookie cross-origin (ADR-0021, point 6). It
  holds a bearer token, which the Rust side keeps in the app's data folder with the
  other per-device state.
- A sign-in lasts until it is signed out, signed out from another device, or unused for
  90 days. Codes are short-lived, and both code requests and attempts are rate-limited.

## Rejected

- **Passwords.** They bring a forgot-password flow, which is itself an emailed code or
  link, so they add a second way in without removing the first.
- **Emailed links.** On an iPad, a link opens in Safari. A Home Screen web app keeps its
  sign-ins apart from Safari's, so the link would sign in the wrong place. A typed code
  signs in wherever it is typed.
- **Passkeys.** Using them from the desktop app's webview on a Mac needs an Apple
  developer entitlement, and avoiding the paid programme is why the web edition exists.
- **Desktop sign-in through the system browser**, as Spotify does. It's only needed when
  a third party owns the sign-in page. A code typed into the app gets the same result
  with no local port and no hand-back.

## Consequences

- Every sign-in depends on email arriving. If Resend is down, nobody new can sign in,
  but devices that are already signed in keep working.
- A lost device is handled with *Sign out of other devices*, or by the owner signing the
  account out everywhere. There's no password to change.
- Telling someone that an email has no account (chosen over silent success for a
  friends-only server) is safe only because of the rate limit.
