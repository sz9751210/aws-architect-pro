// Utility to parse CIDR and check overlaps using BigInt for safety
// Format: x.x.x.x/y

export function ipToBigInt(ip: string): bigint {
  const parts = ip.split('.');
  if (parts.length !== 4) return BigInt(0);
  return (
    (BigInt(parseInt(parts[0], 10)) << 24n) |
    (BigInt(parseInt(parts[1], 10)) << 16n) |
    (BigInt(parseInt(parts[2], 10)) << 8n) |
    BigInt(parseInt(parts[3], 10))
  );
}

function getRange(cidr: string): { start: bigint; end: bigint } | null {
  try {
    const [ip, prefixStr] = cidr.split('/');
    const prefix = parseInt(prefixStr, 10);
    if (isNaN(prefix) || prefix < 0 || prefix > 32) return null;

    const ipVal = ipToBigInt(ip);
    const mask = ~(BigInt(2 ** (32 - prefix)) - 1n) & 0xffffffffn; // Create mask
    
    // For overlap logic, we care about the network address and broadcast address
    const networkAddress = ipVal & mask;
    const broadcastAddress = networkAddress | (~mask & 0xffffffffn);

    return { start: networkAddress, end: broadcastAddress };
  } catch (e) {
    return null;
  }
}

export const isValidCidr = (cidr: string): boolean => {
    const range = getRange(cidr);
    return range !== null;
};

export const checkOverlap = (cidr1: string, cidr2: string): boolean => {
  const range1 = getRange(cidr1);
  const range2 = getRange(cidr2);

  if (!range1 || !range2) return false;

  // Overlap condition: Start1 <= End2 AND Start2 <= End1
  return range1.start <= range2.end && range2.start <= range1.end;
};

export const getTotalIps = (cidr: string): number => {
    const [_, prefixStr] = cidr.split('/');
    const prefix = parseInt(prefixStr, 10);
    if (isNaN(prefix)) return 0;
    return Math.pow(2, 32 - prefix);
}