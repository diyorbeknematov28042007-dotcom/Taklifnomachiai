import { frames, botanical } from './frames';
import { Motif } from './SceneArt';
import { scenes } from './artDirection';
import './edge-art.css';

function Filigree({ bottom }) {
  return <svg className={'edge-rule' + (bottom ? ' lower' : '')} viewBox="0 0 260 32" fill="none" stroke="currentColor">
    {[-1,1].map(side => <g key={side} transform={side === -1 ? 'translate(260 0) scale(-1 1)' : undefined}>
      <path d="M0 12H80Q96 12 107 23C114 30 123 22 119 18S111 18 114 21M71 12Q92 14 101 7Q110 0 120 12" strokeWidth=".85"/>
      <path d="M70 12Q82 14 91 23Q80 23 70 12M104 9Q98 14 91 13Q96 8 104 9" fill="currentColor" stroke="none"/>
      <circle cx="63" cy="12" r="2.25" fill="currentColor"/>
    </g>)}
    <path d="M130 2L137 12 130 22 123 12Z" strokeWidth="1.2"/>
    <path d="M130 7L133 12 130 17 127 12Z" fill="currentColor"/>
  </svg>;
}

function Frost() {
  return <>
    <div className="snow-bank"/>
    {['west','east'].map(side => <span key={side} className={'ice ' + side}>
      {[31,18,40,14,24,30,17].map((size,i) => <span key={i} style={{width:size, transform:'rotate('+(i*17)+'deg)'}}><Motif shape="snow" /></span>)}
    </span>)}
  </>;
}

export function EdgeArt({ id, miniature = false }) {
  const art = frames[id] || frames.w1;
  const [, motif] = scenes[id] || scenes.w1;
  return <div className={'edge-art frame-' + id} aria-hidden="true">
    <div className="edge-border" />
    {!miniature && <>
      <Filigree /><Filigree bottom />
      {id === 'w25' ? <Frost/> : ['west','east'].map(side => <span key={side} className={'edge-side ' + side}>
        <Motif shape={motif} index={0} />
      </span>)}
    </>}
    {art.map((asset,i) => <span key={i} className={'edge-piece side-' + i + ' art-' + asset + (botanical.has(asset) ? ' botanical' : ' upright')}>
      <img src={'/media/trims/' + asset + '.webp'} loading={miniature ? 'lazy' : 'eager'} decoding="async" width="313" height="313" alt="" />
    </span>)}
  </div>;
}

export function FramedTitle({ first, second }) {
  return <>{first}{first && second && <i className="name-join"> &amp; </i>}{second}</>;
}
