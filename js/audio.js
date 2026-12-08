// Música y efectos sintetizados con Web Audio (sin archivos externos)
const Sound = (() => {
  let ctx, timer, step = 0, vol = { music: .5, sfx: .7 };
  const tune = [523,0,659,784,0,659,587,0,494,587,0,784,659,0,523,0];
  function tone(f, dur, type, gain, slide) {
    if (!ctx || !f || gain <= 0) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    vol,
    start() {
      ctx ||= new AudioContext(); ctx.resume();
      timer ||= setInterval(() => {
        tone(tune[step % 16], .18, "triangle", vol.music * .12);
        if (step % 4 === 0) tone([131,110,87,98][(step / 4 | 0) % 4], .4, "sine", vol.music * .2);
        step++;
      }, 190);
    },
    flap: () => tone(300, .1, "square", vol.sfx * .08, 620),
    point: () => { tone(880, .09, "square", vol.sfx * .1); setTimeout(() => tone(1320, .15, "square", vol.sfx * .1), 80); },
    hit: () => tone(180, .35, "sawtooth", vol.sfx * .2, 40)
  };
})();
