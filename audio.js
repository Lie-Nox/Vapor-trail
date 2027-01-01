let ac,osc,gain,filt,noise;
export function initAudio(){
  if(ac)return ac.resume();ac=new AudioContext();
  osc=ac.createOscillator();osc.type='sawtooth';filt=ac.createBiquadFilter();gain=ac.createGain();gain.gain.value=0;
  osc.connect(filt).connect(gain).connect(ac.destination);osc.start();
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
export function engine(jet,thr,on){if(!ac)return;osc.frequency.value=jet?90+thr*90:45+thr*45;filt.frequency.value=jet?1400:320;gain.gain.value=on?.06:0}
function burst(freq,dur,vol){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  s.buffer=noise;f.type='lowpass';f.frequency.value=freq;g.gain.setValueAtTime(vol,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);
  s.connect(f).connect(g).connect(ac.destination);s.start();s.stop(ac.currentTime+dur)}
export const gunSound=d=>d>20?burst(500,.25,.5):burst(2500,.07,.2);
export const screech=()=>burst(3500,.35,.3);
export const boomSound=()=>burst(250,1.4,.8);
export function beep(hz){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=hz;g.gain.value=.08;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.08)}
