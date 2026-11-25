export const MAX_NAME = 48;

export function teamName(value) {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return name.length <= MAX_NAME && !/[\p{Cc}\p{Cf}]/u.test(name) ? name : '';
}

export function rmsDbfs(energy, frames) {
  if (!Number.isFinite(energy) || energy < 0 || !Number.isFinite(frames) || frames <= 0) return undefined;
  if (energy === 0) return 'silence';
  return Math.round(100 * (Math.log10(energy) - Math.log10(frames))) / 10 || 0;
}

export function savedReading({ dbfs, score, clipped }) {
  return {
    dbfs: dbfs === 'silence' || Number.isFinite(dbfs) ? dbfs : undefined,
    score: Number.isInteger(score) && score >= 0 && score <= 100 ? score : null,
    clipped: clipped === true,
  };
}

export function levelPercent(dbfs) {
  return Number.isFinite(dbfs) ? Math.max(0, Math.min(100, (dbfs + 90) * 100 / 90)) : 0;
}

export function clapScore(dbfs) {
  if (dbfs === 'silence') return 0;
  if (!Number.isFinite(dbfs)) return undefined;
  // Avoid floating-point error at half-point boundaries.
  return Math.round(Math.max(0, Math.min(1, (dbfs + 60) / 60)) * 100 + 1e-12);
}

export function createMeter(rate) {
  let frames = 0;
  let energy = 0;
  let clipped = 0;
  let blockEnergy = 0;
  let blockFrames = 0;
  const meterInterval = Math.ceil(rate / 20);

  return {
    consume(samples, post) {
      if (!samples.length) return;
      for (const sample of samples) {
        const square = sample * sample;
        energy += square;
        blockEnergy += square;
        frames++;
        blockFrames++;
        if (Math.abs(sample) >= 0.99) clipped++;
      }
      if (blockFrames >= meterInterval) {
        post({ type: 'level', dbfs: rmsDbfs(blockEnergy, blockFrames), seconds: frames / rate });
        blockEnergy = 0;
        blockFrames = 0;
      }
    },
    result() {
      const dbfs = rmsDbfs(energy, frames);
      return dbfs === undefined
        ? { type: 'error', message: 'No usable microphone samples were received. Try again.' }
        : { type: 'result', dbfs, clipped: clipped / frames >= 0.001, seconds: frames / rate };
    },
  };
}

export function rankReadings(results) {
  const value = reading => reading.dbfs === 'silence' ? -Infinity : reading.dbfs;
  const sorted = results.filter(reading => reading.dbfs !== undefined).sort((a, b) => value(b) - value(a));
  let rank = 0;
  return sorted.map((result, index) => {
    if (index === 0 || result.dbfs !== sorted[index - 1].dbfs) rank = index + 1;
    return { ...result, rank };
  });
}
