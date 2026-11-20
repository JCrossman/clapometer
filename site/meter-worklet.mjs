import { createMeter } from './measure.mjs?v=2';

class CrowdMeter extends AudioWorkletProcessor {
  constructor() {
    super();
    this.meter = createMeter(sampleRate);
    this.roundId = null;
    this.port.onmessage = ({ data }) => {
      if (data.type === 'start' && this.roundId === null) {
        this.meter = createMeter(sampleRate);
        this.roundId = data.id;
        this.started = false;
      } else if (this.roundId !== null && data.id === this.roundId) {
        if (data.type === 'stop') this.port.postMessage({ ...this.meter.result(), id: this.roundId });
        if (data.type === 'stop' || data.type === 'cancel') {
          this.roundId = null;
          this.meter = createMeter(sampleRate);
        }
      }
    };
  }

  process(inputs) {
    const samples = inputs[0]?.[0];
    if (samples?.length) {
      if (this.roundId !== null && !this.started) {
        this.started = true;
        this.port.postMessage({ type: 'live', id: this.roundId });
      }
      this.meter.consume(samples, data => this.port.postMessage({ ...data, id: this.roundId }));
    }
    return true;
  }
}

registerProcessor('crowd-meter', CrowdMeter);
