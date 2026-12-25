import {AbsoluteFill, Composition, Img, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';

export type Line = {time: number; text: string};
export type Props = {title: string; lines: Line[]; audio: string; image: string; accent: string; font: string};
export const defaults: Props = {
  title: 'Lagu_Saya', audio: '', image: '', accent: '#4b2fa8', font: 'Consolas, monospace',
  lines: [
    {time: 0.3, text: 'Ini contoh baris pertama'},
    {time: 2.5, text: 'Tulis lirikmu di kotak bawah'},
    {time: 5, text: 'Lalu tandai waktunya satu per satu'},
    {time: 7.5, text: 'Videomu siap diunduh'},
  ],
};

type Tok = [string, string];
const K = '#ff7ab6', F = '#56d4f5', V = '#c3a6ff', W = '#f4f4ff', P = '#ffd580';
// Mengubah satu baris lirik menjadi "kode" berwarna.
const toCode = (text: string, i: number): Tok[] => {
  const words = text.trim().split(/\s+/);
  const colors = [W, F, V];
  const last = words.length > 1 ? words.pop()! : '';
  const chain = words.flatMap((w, j): Tok[] => [...(j ? [['.', P] as Tok] : []), [w, colors[j % 3]]]);
  const call: Tok[] = [...chain, ['(', P], [last, F], [')', P]];
  const kind = i % 4;
  if (kind === 1) return [['let ', K], ...call, [';', P]];
  if (kind === 2) return [['if ', K], ['(', P], ...call, [')', P]];
  if (kind === 3) return [['await ', K], ...call, [';', P]];
  return [...call, [';', P]];
};

export const Lyrics: React.FC<Props> = ({title, lines, audio, image, accent, font}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  let cur = -1;
  lines.forEach((l, i) => { if (l.time <= t) cur = i; });
  const active = Math.max(cur, 0);
  const start = lines[active]?.time ?? 0;
  const next = lines[active + 1]?.time ?? start + 4;
  const typeFor = Math.max(0.3, Math.min(3, (next - start) * 0.75));
  const progress = cur < 0 ? 0 : Math.min(1, (t - start) / typeFor);
  const slide = Math.min(1, Math.max(0, (t - start) / 0.25));
  const size = width * (width < height ? 0.047 : 0.03);
  const row = size * 2;
  const anchor = height * 0.42;

  return (
    <AbsoluteFill style={{background: '#141233', fontFamily: font, overflow: 'hidden'}}>
      {image ? <Img src={image} style={{position: 'absolute', width, height, objectFit: 'cover', opacity: 0.3}} /> : null}
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 55%, ${accent}aa, transparent 60%)`}} />
      {audio ? <Audio src={audio} /> : null}
      <div style={{position: 'absolute', left: -width * 0.1, top: 0, width: width * 1.25, height: anchor + row * 2, background: '#161a35ee', transform: `rotate(-10deg) translateY(${-height * 0.03}px)`}}>
        <div style={{position: 'absolute', left: width * 0.19, top: height * 0.08, fontSize: size * 0.6, color: '#8b90b8'}}>{title}.js</div>
        <div style={{position: 'absolute', left: 0, top: anchor - row * 0.2, width: '100%', height: row, background: '#ffffff14'}} />
        {lines.map((line, i) => {
          const d = i - active;
          if (d < -6 || d > 0) return null;
          const tokens = toCode(line.text, i);
          const total = tokens.reduce((n, [s]) => n + s.length, 0);
          let left = Math.ceil(total * progress);
          const fit = Math.min(size, (width * 0.78) / (total * 0.6));
          const y = anchor + d * row + (1 - slide) * row;
          return (
            <div key={i} style={{position: 'absolute', left: width * 0.19, top: y, fontSize: fit, fontWeight: 700, whiteSpace: 'pre', opacity: d === 0 ? 1 : Math.max(0.25, 1 + d * 0.13), filter: d === 0 ? 'none' : `blur(${Math.min(6, -d * 1.3)}px)`}}>
              <span style={{position: 'absolute', left: -size * 1.8, color: '#5d628c', fontSize: size * 0.7}}>{i + 1}</span>
              {tokens.map(([s, c], j) => {
                const shown = d === 0 ? s.slice(0, Math.max(0, left)) : s;
                left -= s.length;
                return <span key={j} style={{color: c}}>{shown}</span>;
              })}
              {d === 0 && Math.floor(t * 3) % 2 === 0 ? <span style={{color: F}}>|</span> : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const MyComposition = () => <Composition id="MyComp" component={Lyrics} defaultProps={defaults} durationInFrames={300} fps={30} width={1080} height={1920} />;
