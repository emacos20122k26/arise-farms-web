import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function isPrivateIpv4(address) {
  if (!address || address === '127.0.0.1') return false;
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }
  return parts[0] === 10
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
    || (parts[0] === 192 && parts[1] === 168);
}

export function getLanNetworkInfo(frontendPort = 5173, apiPort = 3000) {
  let selectedAddress = null;
  let selectedAdapter = null;

  const interfaceEntries = Object.entries(os.networkInterfaces());
  const preferredEntries = interfaceEntries.filter(([name]) =>
    /wi-fi|wlan|wireless|ethernet/i.test(name)
    && !/wsl|virtual|veth|vethernet|hyper-v|vpn/i.test(name),
  );
  const candidates = preferredEntries.length > 0 ? preferredEntries : interfaceEntries;

  for (const [name, interfaces] of candidates) {
    for (const entry of interfaces ?? []) {
      if (entry.family !== 'IPv4' || entry.internal) continue;
      if (!isPrivateIpv4(entry.address)) continue;
      if (!selectedAddress) {
        selectedAddress = entry.address;
        selectedAdapter = name;
      }
    }
  }

  const address = selectedAddress;
  return {
    hostname: os.hostname(),
    adapter: selectedAdapter,
    ipv4: address,
    connectionStatus: address ? 'connected' : 'disconnected',
    frontendPort,
    backendPort: apiPort,
    frontendUrl: address ? `http://${address}:${frontendPort}` : null,
    apiUrl: address ? `http://${address}:${apiPort}` : null,
  };
}

export async function getWindowsNetworkProfile() {
  if (process.platform !== 'win32') return { category: 'unknown', warning: null };
  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-Command', '(Get-NetConnectionProfile | Where-Object { $_.IPv4Connectivity -eq "Internet" -or $_.IPv4Connectivity -eq "LocalNetwork" } | Select-Object -First 1 -ExpandProperty NetworkCategory)'],
      { windowsHide: true, timeout: 5000 },
    );
    const category = stdout.trim();
    return {
      category: category || 'unknown',
      warning: /^Public$/i.test(category)
        ? 'Windows classifies this network as Public. Keep the development servers restricted to trusted devices and consider a Private network profile.'
        : null,
    };
  } catch {
    return { category: 'unknown', warning: null };
  }
}
