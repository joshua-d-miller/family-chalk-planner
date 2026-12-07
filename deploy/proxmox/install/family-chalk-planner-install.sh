#!/usr/bin/env bash

# Copyright (c) 2021-2026 community-scripts ORG
# Author: Joshua D. Miller (joshua-d-miller)
# License: MIT | https://github.com/community-scripts/ProxmoxVE/raw/main/LICENSE
# Source: https://github.com/joshua-d-miller/family-chalk-planner

source /dev/stdin <<<"$FUNCTIONS_FILE_PATH"
color
verb_ip6
catch_errors
setting_up_container
network_check
update_os

confirm_external_installer "https://github.com/joshua-d-miller/family-chalk-planner" "https://github.com/joshua-d-miller/family-chalk-planner/blob/main/deploy/install.sh"

msg_info "Installing Dependencies"
$STD apt install -y git
msg_ok "Installed Dependencies"

msg_info "Installing Family Chalk Planner"
RELEASE=$(get_latest_github_release "joshua-d-miller/family-chalk-planner")
# the git checkout is the install: the board's own updater (Update now, the nightly check) keeps it current
$STD git clone --branch "v${RELEASE}" https://github.com/joshua-d-miller/family-chalk-planner.git /opt/family-chalk-planner
# (the face finder for photo framing is ~220 MB and optional: deploy/setup-face.sh adds it later)
$STD bash /opt/family-chalk-planner/deploy/install.sh --no-face
echo "${RELEASE}" >~/.family-chalk-planner
msg_ok "Installed Family Chalk Planner"
msg_ok "Setup code: $(cat /opt/family-chalk-planner/data/setup-code.txt)"

motd_ssh
customize
cleanup_lxc
