import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encodeWavPcm16 } from './wav-pcm16.mjs';

test('PCM16 writes the mono and stereo RIFF headers and preserves interleaving', () => {
  for (const channels of [1, 2]) {
    const { wav, peak, seconds } = encodeWavPcm16([-1, .5, 0, 1], { sampleRate: 44100, channels });
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ');
    assert.equal(wav.readUInt32LE(4), 44);
    assert.equal(wav.readUInt16LE(20), 1);
    assert.equal(wav.readUInt16LE(22), channels);
    assert.equal(wav.readUInt32LE(24), 44100);
    assert.equal(wav.readUInt32LE(28), 88200 * channels);
    assert.equal(wav.readUInt16LE(32), 2 * channels);
    assert.equal(wav.readUInt16LE(34), 16);
    assert.equal(wav.toString('ascii', 36, 40), 'data');
    assert.equal(wav.readUInt32LE(40), 8);
    assert.deepEqual([44, 46, 48, 50].map(i => wav.readInt16LE(i)), [-32767, 16384, 0, 32767]);
    assert.equal(peak, 1);
    assert.equal(seconds, 4 / (44100 * channels));
  }
});

test('PCM16 separates clipping auditions from strict auditions', () => {
  const mono = { sampleRate: 44100, channels: 1 };
  assert.throws(() => encodeWavPcm16([1.1], mono), RangeError);
  assert.throws(() => encodeWavPcm16([NaN], { ...mono, clip: true }), RangeError);
  assert.throws(() => encodeWavPcm16([.5], { ...mono, channels: 2 }), RangeError);
  assert.equal(encodeWavPcm16([1.1], { ...mono, clip: true }).wav.readInt16LE(44), 32767);
});
