# The Proxmox helper script

A [community-scripts](https://community-scripts.org) helper for Family Chalk Planner. One command on a Proxmox host
makes a container and installs the board in it. The two files here are written in their template, ready to copy
into a fork of their development repository, [DevScripts](https://github.com/community-scripts/DevScripts). New
scripts start there. Others test them, and a script that passes moves to
[ProxmoxVE](https://github.com/community-scripts/ProxmoxVE).

- `ct/family-chalk-planner.sh`: runs on the Proxmox host. It makes the container (Debian 13, unprivileged, 1 CPU,
  512 MB RAM, 4 GB disk, amd64 or arm64) and runs the install script inside it. Run again from inside the
  container, it updates the board.
- `install/family-chalk-planner-install.sh`: runs inside the container. It asks before running the board's own
  installer (`confirm_external_installer`, as their Pi-hole script does), clones the newest release to
  `/opt/family-chalk-planner`, runs `deploy/install.sh --no-face`, and shows the setup code.

## Why the board's own installer

The script runs `deploy/install.sh` rather than writing the services itself. That way there is one install for
everyone, and the board's own updater keeps working: 🔄 Update now in the admin console, and the nightly check.
Both need the folder to be a git checkout. The script's update step runs the same updater, `deploy/update.sh`.

The face finder (better photo framing, about 220 MB) is left out to keep the container small. To add it later,
inside the container:

```bash
bash /opt/family-chalk-planner/deploy/setup-face.sh
```

## Trying it before submitting

The scripts load their helpers from community-scripts, so they only run as part of their repository. In a fork of
DevScripts:

1. Copy `ct/family-chalk-planner.sh` to `ct/` and `install/family-chalk-planner-install.sh` to `install/`.
2. Push the fork, then on a Proxmox host (the URL is your fork's raw address):

   ```bash
   bash -c "$(curl -fsSL https://raw.githubusercontent.com/<you>/DevScripts/main/ct/family-chalk-planner.sh)"
   ```

3. Check, and note each for the pull request:
   - The container is made and the install finishes with a setup code.
   - `http://<container IP>:3002/admin` opens, and the setup code makes the admin account.
   - Run the same command again from inside the container (`update`): it says there's no update, or updates.
   - On arm64, if you have one (a Raspberry Pi running Proxmox through PXVirt).

The scripts here are checked with `bash -n` and ShellCheck in this repository's CI. They haven't been run on a
Proxmox host yet: your run is the first.

## The pull request

Open it against `community-scripts/DevScripts` and fill in their template. Their documentation
(community-scripts.org/docs) says what else a new script needs: its page on their website (the JSON file) and the
logo. Their reviewers ask for changes in the pull request. Keep the copy here in step with what they merge.

Text for the description:

> **Family Chalk Planner**: a chalkboard-style family wall calendar for a wall-mounted screen, edited from a
> tablet (Google, iCloud or any CalDAV calendar; chores, meal plan, drawings, photos). Self-hosted, Node.js and
> SQLite, AGPL-3.0. https://github.com/joshua-d-miller/family-chalk-planner
>
> The install script runs the project's own installer after `confirm_external_installer`, as the Pi-hole script
> does: the install is a git checkout, which the board's built-in updater needs (Update now in its admin console,
> and a nightly check). `update_script` runs the same updater. Defaults: Debian 13, 1 CPU, 512 MB, 4 GB, arm64.
> Port 3002. Tested on: _(your Proxmox version, amd64/arm64)_.
