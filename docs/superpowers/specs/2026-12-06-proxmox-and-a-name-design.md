# A Proxmox helper script, and a name for the board: design

Step 10 of PLAN-1.5.0.md (short design).

## Why
So a family on Proxmox can install the board with one command from the Proxmox VE Helper-Scripts (community-scripts),
and give it a name and HTTPS on the home network: HTTPS keeps screens awake and lets the camera (stickers, wake on
motion) and passkeys work. Both are for the families who'll try the board after the call for feedback.

## What Josh decided
- **The helper script is built the way that lets him submit it** to community-scripts (2026-12-06: "Whichever allows
  me to submit it as a helper script"). Josh submits it; it's tested by others in their test repo before it's promoted.
- **The name guide covers both kinds of certificate:** a real domain (Let's Encrypt through the domain's DNS), and a
  home-only name (`chalk.home.lan`) with a homemade certificate authority.

## Approaches (the helper script)
1. **Thin: run the board's own installer** (chosen). Their own Pi-hole script does this: it runs Pi-hole's installer
   after `confirm_external_installer`, and its update step calls `pihole -up`. One install path for everyone; the
   board's own updater (Update now, the nightly check, release or main) keeps working, because the folder stays a
   git checkout.
2. **Native: their helpers only** (`setup_nodejs`, a release download, services written by the script). Their house
   style, but a second installer to keep in step, and the board's own updater can't work without a git checkout.

## The helper script
- In this repo: `deploy/proxmox/ct/family-chalk-planner.sh` and `deploy/proxmox/install/family-chalk-planner-install.sh`,
  in their current template (header with `Copyright (c) 2021-2026 community-scripts ORG`, `Author: Joshua D. Miller`,
  `License: MIT`, `Source:` the repo), ready to copy into a DevScripts fork.
- **Container defaults:** Debian 13, unprivileged, 1 CPU, 512 MB RAM, 4 GB disk, arm64 yes, tags `calendar;family`,
  nesting on (install.md: lets the installer apply systemd sandboxing).
- **Install:** `confirm_external_installer` naming the repo; `git` installed; the repo cloned to
  `/opt/family-chalk-planner` at the newest release tag (`get_latest_github_release`); `deploy/install.sh --no-face`
  run (the face finder is ~220 MB and optional; the guide says how to add it); the setup code shown at the end.
  The version kept in `~/.family-chalk-planner` as their scripts do.
- **Update (`update_script`):** stops with their message if the folder is missing; with `check_for_gh_release`,
  runs the board's own `deploy/update.sh` (which already backs up, picks the release, and restarts).
- **Checked here:** `bash -n` and shellcheck on both; the install script's own steps run against a Debian container
  is not possible here, so Josh's run on Proxmox is the first real one (documented in the PR text Josh pastes).
- **The submission text:** `deploy/proxmox/README.md`: what the script does, how it was tested, and the steps to
  copy the two files into a DevScripts fork and open the PR.

## The name guide (`docs/a-name-and-https.md`, linked from install.md §5 and getting-started)
1. **A name for the board** on the home network: Pi-hole (Local DNS → DNS Records), AdGuard Home (DNS rewrites), or
   the router's own local DNS; pointing at the reverse proxy.
2. **Lead: a real domain** (e.g. `chalk.yourname.com`): the name points at the proxy at home only; the certificate
   from Let's Encrypt through a DNS challenge (Nginx Proxy Manager or Caddy with the DNS provider's token), so the
   board is never open to the internet. Every tablet trusts it with nothing to install.
3. **Home-only: `chalk.home.lan`** with Caddy's own certificate authority (`tls internal`): how to copy its root
   certificate to each screen and trust it (Android: Settings → Security → Install a certificate → CA certificate;
   iPad: profile, then Certificate Trust Settings; desktop browsers), and the catch: some kiosk apps and Android's
   app webviews don't trust user-installed certificates (say which to test, and that the real domain avoids it).
4. **Then the board:** the https address and the proxy's address in ⚙️ Board → On your network (as install.md says),
   WebSockets on, buffering off.
- Not a step-by-step for every router; names the menus for the common ones.

## Non-goals
- No public exposure of the board (cloud.md covers Cloudflare Tunnel already).
- No change to `deploy/install.sh` unless the script needs an option it lacks (then the smallest one, tested by
  test/deploy-scripts.sh).

## Left to the builder
- Exact helper names in their current template (check the newest ct/ and install/ scripts in ProxmoxVE before writing).
- Wording of the guide, and which proxy to show first (Nginx Proxy Manager, as install.md does).
