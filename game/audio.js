// All sounds are synthesized on the device. The game RNG stays untouched.
let enabled = true;
let context;
let master;
let buses;
let channelName='effects';
let musicAt=0;
let lastWork=-1;
const volumes={music:.25,ambient:.8,effects:.8};
export function setVolumes(settings){
  for(const key of Object.keys(volumes)){
    const value=settings[key];
    if(Number.isFinite(value))volumes[key]=Math.max(0,Math.min(1,value));
    if(buses)buses[key].gain.setTargetAtTime(volumes[key],context.currentTime,.025);
  }
}
let noise;
let ambientAt = 0;
let lastClash = -Infinity;

function unlock() {
  if (!enabled || typeof window === 'undefined') return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!context) {
      context = new Audio();
      master = context.createGain();
      master.gain.value = 0.32;
      master.connect(context.destination);
      buses=Object.fromEntries(Object.entries(volumes).map(([name,v])=>{const bus=context.createGain();bus.gain.value=v;bus.connect(master);return [name,bus]}));
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const channel = noise.getChannelData(0);
      for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  } catch { /* Silent mode on devices without an available audio output. */ }
}

if (typeof document !== 'undefined') {
  for (const event of ['pointerdown', 'keydown', 'touchend']) {
    document.addEventListener(event, unlock, { passive: true });
  }
}

export function setAudio(value) {
  enabled = Boolean(value);
  if (enabled && typeof navigator !== 'undefined' && navigator.userActivation?.isActive) unlock();
  if (master) {
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(enabled ? 0.32 : 0, context.currentTime, 0.016);
  }
}

function envelope(start, length, volume, attack) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(buses[channelName]);
  return gain;
}

function tone(hz, endHz, offset, length, volume, shape = 'sine', attack = 0.012) {
  const start = context.currentTime + offset;
  const oscillator = context.createOscillator();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(hz, start);
  oscillator.frequency.exponentialRampToValueAtTime(endHz, start + length);
  const gain = envelope(start, length, volume, attack);
  oscillator.connect(gain);
  oscillator.start(start);
  oscillator.stop(start + length);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
}

function rustle(offset, length, volume, frequency, filterType = 'lowpass', attack = 0.008) {
  const start = context.currentTime + offset;
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = frequency;
  const gain = envelope(start, length, volume, attack);
  source.connect(filter);
  filter.connect(gain);
  source.start(start, Math.random());
  source.stop(start + length);
  source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
}

function bell(pitch, delay, length, volume) {
  tone(pitch, pitch * 0.99, delay, length, volume);
  tone(pitch * 2.71, pitch * 2.69, delay, length * 0.42, volume * 0.32);
}

function strike(delay = 0) {
  rustle(delay, 0.12, 0.29, 2100, 'highpass');
  bell(710, delay, 0.25, 0.19);
  tone(135, 51, delay, 0.14, 0.27, 'triangle');
}

export function sound(name) {
  if (!enabled || (typeof document !== 'undefined' && document.hidden)) return;
  if (!context && typeof navigator !== 'undefined' && navigator.userActivation?.isActive) unlock();
  if (context?.state !== 'running') return;
  switch (name) {
    case 'chop':
    case 'build':
      rustle(0,.09,.19,620,'bandpass');tone(93,46,0,.1,.14,'triangle');break;
    case 'forge':bell(830,0,.35,.14);break;
    case 'rare': [262,392,523,659].forEach((n,i)=>bell(n,i*.15,.7,.13));break;
    case 'spin':
      rustle(0, 0.72, 0.18, 1600, 'bandpass', 0.1);
      for (let i = 0; i < 10; i++) tone(155 + i * 9, 65, i * 0.052, 0.063, 0.16, 'triangle');
      break;
    case 'stop':
      tone(172, 57, 0, 0.14, 0.48, 'triangle');
      bell(440, 0.028, 0.3, 0.17);
      break;
    case 'power':
      [294, 440, 587, 880].forEach((pitch, i) => bell(pitch, i * 0.072, 0.65, 0.23));
      break;
    case 'thunder':
      rustle(0, 0.2, 0.75, 3000);
      rustle(0.08, 1.9, 0.7, 210, 'lowpass', 0.05);
      tone(87, 32, 0, 1.35, 0.39, 'triangle');
      break;
    case 'battle':
      if (context.currentTime - lastClash < 0.22) return;
      lastClash = context.currentTime;
      strike();
      break;
    case 'warning':
      [0, 0.45].forEach(delay => tone(155, 196, delay, 0.41, 0.25, 'sawtooth', 0.07));
      break;
    case 'win':
      [294, 370, 440, 587].forEach((pitch, i) => bell(pitch, i * 0.15, 0.8, 0.32));
      break;
    case 'lose':
      [294, 262, 220, 147].forEach((pitch, i) => tone(pitch, pitch * 0.98, i * 0.22, 0.72, 0.27, 'triangle'));
      break;
  }
}

export function ambience(world) {
  if (!enabled || !world || context?.state !== 'running' || document.hidden || world.speed === 0) return;
  const now = context.currentTime;
  if(now>=musicAt){
    channelName='music';
    [110,165,220,196].forEach((pitch,index)=>tone(pitch,pitch,index*.68,1.7,.095,'sine',.32));
    musicAt=now+7;
    channelName='effects';
  }
  const work=world.signals?.findLast(s=>['chop','build','forge','rare'].includes(s.kind)&&s.at>lastWork);
  if(work){lastWork=work.at;sound(work.kind)}
  if (now < ambientAt) return;
  ambientAt = now + 2 + Math.random() * 2;
  if (world.battle?.units?.length) { sound('battle'); return; }
  channelName='ambient';
  rustle(0, 2.5, 0.085, 1150, 'bandpass', 0.55);
  const hour = ((world.time || 0) / 60) % 1;
  if (hour < 0.68 && Math.random() < 0.67) {
    const pitch = 1850 + Math.random() * 900;
    tone(pitch, pitch * 1.38, 0.28, 0.14, 0.09);
    tone(pitch * 1.15, pitch * 0.83, 0.48, 0.16, 0.079);
  }
  if (world.buildings?.some(building => building.type === 'Костёр')) {
    for (let i = 0; i < 3; i++) rustle(i * 0.35 + Math.random() * 0.23, 0.04, 0.12, 2200);
  }
  if (world.buildings?.some(building => /кузниц/i.test(building.type)) && Math.random() < 0.35) {
    bell(825, 0.46, 0.33, 0.1);
    bell(825, 0.95, 0.33, 0.08);
  }
  channelName='effects';
}
