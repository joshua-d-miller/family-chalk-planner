#!/usr/bin/env bash
_cs_boot="${COMMUNITY_SCRIPTS_CORE_DIR:-$(dirname "${BASH_SOURCE[0]}")/../../core}/core/build.func"
source "$_cs_boot" 2>/dev/null || source <(curl -fsSL "${COMMUNITY_SCRIPTS_CORE_URL:-https://raw.githubusercontent.com/community-scripts/core/main}/core/build.func")
# Copyright (c) 2021-2026 community-scripts ORG
# Author: Joshua D. Miller (joshua-d-miller)
# License: MIT | https://github.com/community-scripts/ProxmoxVE/raw/main/LICENSE
# Source: https://github.com/joshua-d-miller/family-chalk-planner

APP="Family Chalk Planner"
var_tags="${var_tags:-calendar;family}"
var_cpu="${var_cpu:-1}"
var_ram="${var_ram:-512}"
var_disk="${var_disk:-4}"
var_os="${var_os:-debian}"
var_version="${var_version:-13}"
var_arm64="${var_arm64:-yes}"
var_unprivileged="${var_unprivileged:-1}"

header_info "$APP"
variables
color
catch_errors

function update_script() {
  header_info
  check_container_storage
  check_container_resources

  if [[ ! -d /opt/family-chalk-planner/.git ]]; then
    msg_error "No ${APP} Installation Found!"
    exit
  fi
  if check_for_gh_release "family-chalk-planner" "joshua-d-miller/family-chalk-planner"; then
    msg_info "Updating ${APP} to ${CHECK_UPDATE_RELEASE}"
    # the board's own updater: a backup first, then the release, and the service restarted
    $STD bash /opt/family-chalk-planner/deploy/update.sh
    echo "${CHECK_UPDATE_RELEASE#v}" >~/.family-chalk-planner
    msg_ok "Updated ${APP} to ${CHECK_UPDATE_RELEASE}"
    msg_ok "Updated successfully!"
  fi
  exit
}

start
build_container
description

msg_ok "Completed successfully!\n"
echo -e "${CREATING}${GN}${APP} setup has been successfully initialized!${CL}"
echo -e "${INFO}${YW}Open the admin console and type the setup code shown above:${CL}"
echo -e "${GATEWAY}${BGN}http://${IP}:3002/admin${CL}"
