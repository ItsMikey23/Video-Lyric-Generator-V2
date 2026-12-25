import {AbsoluteFill, Composition, Img, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';

export type Line = {time: number; text: string};
export type Props = {title: string; lines: Line[]; audio: string; image: string; accent: string; font: string; start: number};
export const defaults: Props = {
  title: 'Lagu_Saya', audio: '', image: '', accent: '#4b2fa8', start: 0, font: 'Consolas, monospace',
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

const SIZE = 40, ROW = 84, LEFT = 100, TOP = 190, BOARD = 1900;
const isWord = (c: string) => c === W || c === F || c === V;
let ctx: CanvasRenderingContext2D | null = null;
const measure = (s: string, font: string) => {
  ctx = ctx || document.createElement('canvas').getContext('2d')!;
  ctx.font = `700 ${SIZE}px ${font}`;
  return ctx.measureText(s).width;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => clamp(v) * clamp(v) * (3 - 2 * clamp(v));

export const Lyrics: React.FC<Props> = ({title, lines, audio, image, accent, font, start}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const local = frame / fps;
  const t = local + start; // waktu pada lagu asli

  // Posisi dan waktu ketik setiap potongan kode (ukuran huruf selalu sama).
  const rows = lines.map((line, i) => {
    const tokens = toCode(line.text, i);
    const next = lines[i + 1]?.time ?? line.time + 4;
    const typeFor = Math.max(0.3, Math.min(4, (next - line.time) * 0.75));
    const letters = tokens.reduce((n, [s, c]) => n + (isWord(c) ? s.length : 0), 0) || 1;
    let x = LEFT, typed = 0;
    return tokens.map(([s, c]) => {
      const from = line.time + (typeFor * typed) / letters;
      if (isWord(c)) typed += s.length;
      const to = line.time + (typeFor * typed) / letters;
      const tok = {s, c, x, w: measure(s, font), from, to};
      x += tok.w;
      return tok;
    });
  });

  const indexAt = (time: number) => lines.reduce((found, l, i) => (l.time <= time ? i : found), 0);
  const cursorAt = (time: number) => {
    const i = indexAt(time);
    let x = LEFT;
    for (const k of rows[i] ?? []) {
      if (time >= k.from) x = k.x + k.w * (k.to > k.from ? clamp((time - k.from) / (k.to - k.from)) : 1);
    }
    return {x, y: TOP + i * ROW + ROW / 2};
  };
  // Kamera meluncur halus: rata-rata berbobot posisi kursor sebelum dan sesudah saat ini.
  let camX = 0, camY = 0, total = 0;
  for (let n = -24; n <= 24; n++) {
    const weight = 25 - Math.abs(n);
    const c = cursorAt(t + n / 30);
    camX += c.x * weight;
    camY += c.y * weight;
    total += weight;
  }
  camX /= total;
  camY /= total;
  const active = indexAt(t);
  const intro = ease((local - 0.2) / 1.6);
  const portrait = width < height;
  const near = (portrait ? 1.35 : 1.5) * (width / (portrait ? 1080 : 1920));
  const far = near * 0.6;
  const zoom = far + (near - far) * intro + Math.sin(local * 0.9) * near * 0.06;
  const fx = 480 + (camX - 480) * intro + Math.sin(local * 0.8) * 45;
  const fy = 480 + (camY - 480) * intro + Math.cos(local * 0.65) * 30;
  const tilt = -10 + Math.sin(local * 0.7) * 2.5;
  const height_ = TOP + Math.max(lines.length + 2, 10) * ROW;

  return (
    <AbsoluteFill style={{background: '#110f2b', fontFamily: font, fontWeight: 700, overflow: 'hidden'}}>
      {image ? <Img src={image} style={{position: 'absolute', width, height, objectFit: 'cover', opacity: 0.25}} /> : null}
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 70%, ${accent}cc, transparent 62%)`}} />
      {audio ? <Audio src={audio} trimBefore={Math.round(start * fps)} /> : null}
      <div style={{position: 'absolute', left: width * 0.56, top: height * 0.45, transform: `rotate(${tilt}deg) scale(${zoom}) translate(${-fx}px, ${-fy}px)`, transformOrigin: '0 0'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: BOARD, height: height_, background: '#171a36', borderRadius: 24, boxShadow: `0 0 90px ${accent}`}} />
        {['#ff5f57', '#febc2e', '#28c840'].map((c, i) => <div key={c} style={{position: 'absolute', left: 28 + i * 34, top: 30, width: 20, height: 20, borderRadius: 10, background: c}} />)}
        <div style={{position: 'absolute', left: 150, top: 14, padding: '10px 28px', background: '#252a52', borderRadius: 10, color: '#fff', fontSize: 26, whiteSpace: 'pre'}}>{title}.js</div>
        <div style={{position: 'absolute', left: LEFT, top: 105, color: '#6b709c', fontSize: 30, whiteSpace: 'pre'}}>{`// ${title.replace(/_/g, ' ')}`}</div>
        <div style={{position: 'absolute', left: 0, top: camY - ROW / 2, width: BOARD, height: ROW, background: '#ffffff12', opacity: intro}} />
        {rows.map((tokens, i) => {
          const d = i - active;
          if (d < -7 || d > 8) return null;
          const y = TOP + i * ROW;
          const far_ = Math.abs(d);
          return (
            <div key={i} style={{position: 'absolute', left: 0, top: y, height: ROW, opacity: d === 0 ? 1 : Math.max(0.2, (d < 0 ? 0.9 : 0.55) - far_ * 0.08), filter: d === 0 ? 'none' : `blur(${Math.min(5, far_ * 0.9)}px)`}}>
              <span style={{position: 'absolute', left: 36, top: 24, color: '#5d628c', fontSize: 28}}>{i + 1}</span>
              {tokens.map((k, j) => {
                const p = k.to > k.from ? clamp((t - k.from) / (k.to - k.from)) : 1;
                const shown = isWord(k.c) ? (t < k.from ? '' : k.s.slice(0, Math.ceil(k.s.length * p))) : k.s;
                return <span key={j} style={{position: 'absolute', left: k.x, top: 16, fontSize: SIZE, color: k.c, whiteSpace: 'pre'}}>{shown}</span>;
              })}
            </div>
          );
        })}
        {(rows[active] ?? []).filter((k) => isWord(k.c) && t >= k.from && t < k.to).map((k) => {
          const y = TOP + active * ROW;
          const caret = k.x + k.w * clamp((t - k.from) / (k.to - k.from));
          return (
            <div key={k.x}>
              <div style={{position: 'absolute', left: k.x - 8, top: y + 10, width: k.w + 16, height: ROW - 20, border: `3px solid ${F}`, borderRadius: 10, background: '#56d4f522'}} />
              <div style={{position: 'absolute', left: k.x, top: y + ROW - 4, width: 300, padding: 8, background: '#22264a', borderRadius: 10, fontSize: 26, color: '#c9ccee'}}>
                {[k.s, `${k.s}()`, `${k.s}: true`].map((s, n) => <div key={n} style={{padding: '4px 12px', height: 36, background: n === 0 ? '#3a4080' : 'transparent', whiteSpace: 'pre'}}>{`• ${s}`}</div>)}
              </div>
              <div style={{position: 'absolute', left: caret - 40, top: y - 68, width: 90, height: 58, border: `3px solid ${P}`, borderRadius: 18, background: '#2a1f35', color: P, fontSize: 28, textAlign: 'center', lineHeight: '52px'}}>{['^_^', 'o_o', '>_<', '-_-'][active % 4]}</div>
            </div>
          );
        })}
        {Math.floor(t * 3) % 2 === 0 ? <div style={{position: 'absolute', left: cursorAt(t).x + 2, top: cursorAt(t).y - 24, width: 4, height: 48, background: F}} /> : null}
      </div>
    </AbsoluteFill>
  );
};

export const MyComposition = () => <Composition id="MyComp" component={Lyrics} defaultProps={defaults} durationInFrames={300} fps={30} width={1080} height={1920} />;
