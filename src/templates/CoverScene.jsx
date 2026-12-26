import { EdgeArt } from './EdgeArt';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Motif, Tracery } from './SceneArt';
import { scenes } from './artDirection';
import './cover-scene.css';

export const InvitationArt = createContext('w1');

const sizeByShape = {
  plane:34, crane:32, cherry:26, train:62, bike:37, car:54, cap:38, rocket:36, dove:36,
  bird:23, balloon:30, confetti:9, spark:13, lantern:27, bubble:22, gold:6, light:10, pearl:11,
  comet:70, cloud:68, leaf:18, lavender:24, rain:10, note:22, key:26, diamond:11, speed:72,
};

function Particles({ spec }) {
  const [scene, shape, motion, count] = spec;
  return Array.from({ length:count }, (_, i) => {
    const drift = ['glint','hover','sway','petals','rise','rain','fold','weave','toss'].includes(motion);
    const inset = 3 + (i * 7) % 15;
    const x = drift ? (i % 2 ? 94 - inset : inset) : (i * 37 + 12) % 89 + 4;
    const y = (i * 23 + 5) % 82 + 8;
    const duration = ({ rain: 2.9, glint: 3.6, petals: 7.2, race: 4, orbit: 22, rise:9,
      breeze:12, shoot:6, steps:6, flight:11, travel:10, launch:8, hover:4.5, toss:7, weave:8, fold:9, sway:6 })[motion];
    const durationSec = ['steps','orbit','travel','race'].includes(motion) ? duration : duration * (.9 + i%4 * .13);
    const offset = motion === 'steps' ? i * .45 : -durationSec * ((i * .618 + .12) % 1);
    return <span key={i} className="scene-mote" style={{
      '--x': x + '%', '--y': y + '%', '--mirror': i%2 ? -1 : 1,
      '--s': (sizeByShape[shape] || 17) * (i%3 === 2 ? .74 : i%3 === 1 ? 1.16 : 1) + 'px',
      '--cycle': durationSec + 's', '--delay': offset + 's', '--i': i,
      '--orbit': 360*i/count + 'deg', '--lane': (scene === 'sky' ? 7 : 17) + (i*11)%29 + '%',
    }}><Motif shape={shape} index={i} /></span>;
  });
}

function TapBloom({ tap, shape }) {
  return <span className="scene-touch" style={{ left: tap.x, top: tap.y }}>
    {Array.from({length:7}, (_,i) => <span key={i} style={{ '--angle': i * 360 / 7 + 'deg' }}>
      <Motif shape={i%2 ? 'spark' : shape} index={i} /></span>)}
  </span>;
}

// Repeat the principal action on demand, without resetting all ambient motion.
const replayOnTap = new Set(['curtain-pull', 'trace-foil', 'liftoff', 'cross-scene', 'folded-flight', 'meet', 'foil-sweep']);

export default function CoverScene() {
  const id = useContext(InvitationArt);
  const spec = scenes[id] || scenes.w1;
  const [scene, shape, motion] = spec;
  const ref = useRef(null);
  const [tap, setTap] = useState(null);
  useEffect(() => {
    const layer = ref.current;
    const host = layer.parentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = true;
    let clearTap;
    const sync = () => {
      layer.classList.toggle('still', document.hidden || !inView);
      host.classList.toggle('scene-rest', document.hidden || !inView);
    };
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    const burst = event => {
      if (reduced.matches || event.target.closest('a,button,input,textarea,summary,select')) return;
      for (const animation of layer.getAnimations?.({ subtree: true }) || []) {
        if (replayOnTap.has(animation.animationName)) animation.currentTime = 0;
      }
      const box = layer.getBoundingClientRect();
      setTap({ key:event.timeStamp, x:event.clientX - box.left, y:event.clientY - box.top });
      clearTimeout(clearTap);
      clearTap = setTimeout(() => setTap(null), 1300);
    };
    sync();
    observer?.observe(host);
    host.addEventListener('click', burst);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearTimeout(clearTap);
      observer?.disconnect();
      host.removeEventListener('click', burst);
      host.classList.remove('scene-rest');
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  return <>
    <EdgeArt id={id} />
    <div ref={ref} className={'cover-scene scene-' + scene + ' path-' + motion + ' shape-' + shape} aria-hidden="true">
      <div className="scene-light" />
      <Tracery scene={scene} />
      <Particles spec={spec} />
      {tap && <TapBloom key={tap.key} tap={tap} shape={shape} />}
    </div>
  </>;
}
