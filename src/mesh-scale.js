// A one-metre inner grid preserves the banks, stair landings and crests.
export function gridStride(x, z) {
  if (x >= -256 && x < 640 && z >= -384 && z < 512) return 1;
  if (x >= -515 && x < 1792 && z >= -1024 && z < 768) return 2;
  if (x >= -1650 && x < 2280 && z >= -1470 && z < 1856) return 4;
  if (Math.abs(x) < 3000 && Math.abs(z) < 3500) return 8;
  if (Math.abs(x) < 5480 && Math.abs(z) < 5480) return 16;
  if (Math.abs(x) < 9010 && Math.abs(z) < 9080) return 32;
  return 64;
}
