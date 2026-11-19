export const ROUND_SECONDS = 8;
export const COUNTDOWN_SECONDS = 3;
export const MAX_NAME = 48;

export function teamName(value) {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return name.length <= MAX_NAME && !/[\p{Cc}\p{Cf}]/u.test(name) ? name : '';
}

export function loudness(energy, frames) {
  if (!Number.isFinite(energy) || energy <= 0 || !Number.isFinite(frames) || frames <= 0) return 0;
  const decibels = 10 * Math.log10(energy / frames);
  return Math.round(Math.max(0, Math.min(100, (decibels + 60) * (100 / 60))));
}

export function meterWindow(rate) {
  const countIn = COUNTDOWN_SECONDS * rate;
  const total = ROUND_SECONDS * rate;
  let countdown = 0;
  let frames = 0;
  let energy = 0;
  let clipped = 0;
  let lastSecond = COUNTDOWN_SECONDS;
  let blockEnergy = 0;
  let blockFrames = 0;
  const meterInterval = Math.ceil(rate / 20);

  return function consume(samples, post) {
    let start = 0;
    if (countdown < countIn) {
      start = Math.min(samples.length, countIn - countdown);
      countdown += start;
      const seconds = Math.ceil((countIn - countdown) / rate);
      if (seconds !== lastSecond) {
        lastSecond = seconds;
        if (seconds) post({ type: 'countdown', seconds });
        else post({ type: 'live', seconds: ROUND_SECONDS });
      }
    }

    for (let i = start; i < samples.length && frames < total; i++) {
      const sample = samples[i];
      const square = sample * sample;
      energy += square;
      blockEnergy += square;
      frames++;
      blockFrames++;
      if (Math.abs(sample) >= 0.99) clipped++;
    }

    if (frames === total) {
      post({ type: 'result', score: loudness(energy, total), clipped: clipped / total >= 0.001 });
      return true;
    }
    if (blockFrames >= meterInterval) {
      post({ type: 'level', level: loudness(blockEnergy, blockFrames), seconds: Math.ceil((total - frames) / rate) });
      blockEnergy = 0;
      blockFrames = 0;
    }
    return false;
  };
}

export function rankScores(results) {
  const sorted = [...results].sort((a, b) => b.score - a.score);
  let rank = 0;
  return sorted.map((result, index) => {
    if (index === 0 || result.score !== sorted[index - 1].score) rank = index + 1;
    return { ...result, rank };
  });
}
