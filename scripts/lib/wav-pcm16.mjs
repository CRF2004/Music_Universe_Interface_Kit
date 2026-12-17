export function encodeWavPcm16(samples, { sampleRate, channels, clip = false }) {
  if (![1, 2].includes(channels) || samples.length % channels !== 0 ||
      !Number.isSafeInteger(sampleRate) || sampleRate < 1 || sampleRate * channels * 2 > 0xffffffff) {
    throw new RangeError('Invalid WAV sample rate or channel layout.');
  }

  const blockAlign = channels * 2;
  const dataSize = samples.length * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(channels, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * blockAlign, 28);
  wav.writeUInt16LE(blockAlign, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataSize, 40);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    if (!Number.isFinite(sample) || (!clip && Math.abs(sample) > 1)) {
      throw new RangeError(`Non-finite or clipping sample at index ${i}.`);
    }
    const bounded = Math.max(-1, Math.min(1, sample));
    peak = Math.max(peak, Math.abs(bounded));
    wav.writeInt16LE(Math.round(bounded * 32767), 44 + i * 2);
  }
  return { wav, peak, seconds: samples.length / (sampleRate * channels) };
}
