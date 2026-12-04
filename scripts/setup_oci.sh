#!/usr/bin/env bash
set -euo pipefail

# Oracle Cloud Free Tier (VM.Standard.E2.1.Micro - AMD64 / 1GB RAM) Setup Script
# Usage: bash scripts/setup_oci.sh

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SWAP_SIZE="${SWAP_SIZE:-4G}"

echo "=== [1/6] Configure ${SWAP_SIZE} Swap for 1GB RAM VM ==="
if ! swapon --show | grep -q "/swapfile"; then
  sudo fallocate -l "${SWAP_SIZE}" /swapfile || sudo dd if=/dev/zero of=/swapfile bs=1M count=4096
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  if ! grep -q "^/swapfile " /etc/fstab; then
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  fi
  sudo sysctl -w vm.swappiness=60
  echo 'vm.swappiness=60' | sudo tee /etc/sysctl.d/99-neoburi-swap.conf >/dev/null
else
  echo "Swap already enabled."
fi

echo "=== [2/6] Install base packages (git, curl, flock, Node.js 22, gh) ==="
if command -v apt-get >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y git curl util-linux ca-certificates gnupg
  if ! command -v node >/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt-get install -y nodejs
  fi
  if ! command -v gh >/dev/null 2>&1; then
    curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
    sudo chmod go+r /usr/share/keyrings/githubcli-archive-keyring.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list >/dev/null
    sudo apt-get update -y
    sudo apt-get install -y gh
  fi
elif command -v dnf >/dev/null 2>&1; then
  sudo dnf install -y git curl util-linux
  if ! command -v node >/dev/null 2>&1; then
    curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
    sudo dnf install -y nodejs
  fi
  if ! command -v gh >/dev/null 2>&1; then
    sudo dnf install -y 'dnf-command(config-manager)' || true
    sudo dnf config-manager --add-repo https://cli.github.com/packages/rpm/gh-cli.repo || true
    sudo dnf install -y gh
  fi
fi

echo "=== [3/6] Install Antigravity CLI (agy) ==="
if ! command -v agy >/dev/null 2>&1; then
  curl -fsSL https://antigravity.google/cli/install.sh | bash
  export PATH="$HOME/.local/bin:$PATH"
  if ! grep -q '$HOME/.local/bin' "$HOME/.bashrc"; then
    echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.bashrc"
  fi
fi

echo "=== [4/6] Install Tailscale (private access with 0 open public ports) ==="
if ! command -v tailscale >/dev/null 2>&1; then
  curl -fsSL https://tailscale.com/install.sh | sh
fi

echo "=== [5/6] Install systemd service (neoburi-studio.service) ==="
SERVICE_FILE="/etc/systemd/system/neoburi-studio.service"
NODE_BIN="$(command -v node)"
sudo tee "$SERVICE_FILE" >/dev/null <<EOF
[Unit]
Description=NEOBURI Game Factory Studio
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${USER}
WorkingDirectory=${REPO_DIR}
Environment=HOME=${HOME}
Environment=PATH=${HOME}/.local/bin:/usr/local/bin:/usr/bin:/bin
Environment=STUDIO_HOST=127.0.0.1
Environment=STUDIO_PORT=8787
Environment=AUTO_PUSH=1
ExecStart=${NODE_BIN} ${REPO_DIR}/studio/server.mjs
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now neoburi-studio.service

echo "=== [6/6] Setup summary ==="
cat <<NOTE

Next manual one-time steps on this OCI VM:
1. Authenticate GitHub CLI:
   gh auth login
2. Authenticate Antigravity CLI (headless login URL will print):
   agy
3. Connect Tailscale & expose Studio privately (no public firewall ports needed):
   sudo tailscale up
   sudo tailscale serve --bg 8787
4. Optional cron schedule (KST via CRON_TZ=Asia/Seoul, serialized with flock):
   (crontab -l 2>/dev/null; cat <<'CRON'
CRON_TZ=Asia/Seoul
0 1 * * * flock -n /tmp/neoburi-factory.lock bash -lc 'cd ${REPO_DIR} && AUTO_PUSH=1 ${NODE_BIN} scripts/pipeline.mjs idea >> ${REPO_DIR}/cron-idea.log 2>&1'
0 3 * * 1,3,5 flock -n /tmp/neoburi-factory.lock bash -lc 'cd ${REPO_DIR} && AUTO_PUSH=1 ${NODE_BIN} scripts/pipeline.mjs brainstorm >> ${REPO_DIR}/cron-brainstorm.log 2>&1'
0 5 * * * flock -n /tmp/neoburi-factory.lock bash -lc 'cd ${REPO_DIR} && AUTO_PUSH=1 ${NODE_BIN} scripts/pipeline.mjs review >> ${REPO_DIR}/cron-review.log 2>&1'
CRON
   ) | crontab -
NOTE
