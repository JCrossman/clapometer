import { meterWindow } from './measure.mjs';

class CrowdMeter extends AudioWorkletProcessor {
  constructor() {
    super();
    this.consume = meterWindow(sampleRate);
  }

  process(inputs) {
    const samples = inputs[0]?.[0];
    return !samples?.length || !this.consume(samples, data => this.port.postMessage(data));
  }
}

registerProcessor('crowd-meter', CrowdMeter);
