import React, {useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {renderMediaOnWeb} from '@remotion/web-renderer';
import {Lyrics, defaults, Line} from '../src/Composition';

const stamp = (s: number) => `[${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}]`;
const parse = (raw: string): Line[] =>
  raw.split('\n').flatMap((row) => {
    const m = row.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);
    return m && m[3].trim() ? [{time: Number(m[1]) * 60 + Number(m[2]), text: m[3].trim()}] : [];
  }).sort((a, b) => a.time - b.time);

const App = () => {
  const [title, setTitle] = useState(defaults.title);
  const [raw, setRaw] = useState(defaults.lines.map((l) => stamp(l.time) + ' ' + l.text).join('\n'));
  const [audio, setAudio] = useState('');
  const [length, setLength] = useState(10);
  const [fromText, setFrom] = useState('');
  const [untilText, setUntil] = useState(''); // kosong = sampai akhir lagu
  const from = Number(fromText);
  const until = Number(untilText);
  const [image, setImage] = useState('');
  const [accent, setAccent] = useState(defaults.accent);
  const [font, setFont] = useState(defaults.font);
  const [fps, setFps] = useState(30);
  const [wide, setWide] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState('');
  const tapper = useRef<HTMLAudioElement>(null);

  const lines = useMemo(() => parse(raw), [raw]);
  const start = Math.min(Math.max(0, from), Math.max(0, length - 1));
  const end = until > start ? Math.min(until, length) : length;
  const props = {title, lines, audio, image, accent, font, start};
  const frames = Math.max(1, Math.ceil((end - start) * fps));
  const width = wide ? 1920 : 1080;
  const height = wide ? 1080 : 1920;

  const mark = () => {
    const rows = raw.split('\n');
    const i = rows.findIndex((r) => r.trim() && !/^\[\d/.test(r));
    if (i < 0 || !tapper.current) return;
    rows[i] = stamp(tapper.current.currentTime) + ' ' + rows[i];
    setRaw(rows.join('\n'));
  };
  const download = async () => {
    setDone(0); setError('');
    try {
      const {getBlob} = await renderMediaOnWeb({
        composition: {id: 'lirik', component: Lyrics, durationInFrames: frames, fps, width, height},
        inputProps: props,
        licenseKey: 'free-license',
        videoBitrate: 'very-high',
        onProgress: ({renderedFrames}) => setDone(renderedFrames),
      });
      const url = URL.createObjectURL(await getBlob());
      Object.assign(document.createElement('a'), {href: url, download: 'video-lirik.mp4'}).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      setError('Gagal membuat video: ' + (e as Error).message);
    }
    setDone(null);
  };

  return (
    <>
      <h1>Pembuat Video Lirik</h1>
      <div className="panel">
      <label>1. Lagu (MP3)<br /><input type="file" accept="audio/*" onChange={(e) => e.target.files?.[0] && (setAudio(URL.createObjectURL(e.target.files[0])), setFrom(''), setUntil(''))} /></label>
      <label>2. Lirik, satu baris per kalimat (format .lrc bisa langsung ditempel)
        <textarea rows={10} value={raw} onChange={(e) => setRaw(e.target.value)} /></label>
      {audio && (
        <div>
          <p>3. Hapus contoh, tempel lirik tanpa waktu, putar lagu, lalu klik tombol tiap baris mulai dinyanyikan.</p>
          <audio ref={tapper} src={audio} controls onLoadedMetadata={(e) => setLength(e.currentTarget.duration)} />
          <br /><button onClick={mark}>Tandai baris berikutnya</button>
          <p>4. Potong lagu (detik). Geser pemutar di atas ke titik yang diinginkan, lalu klik tombolnya.</p>
          <div className="row">
            <label>Mulai<input type="number" min={0} step={0.1} placeholder="0" value={fromText} onChange={(e) => setFrom(e.target.value)} />
              <button onClick={() => setFrom(tapper.current!.currentTime.toFixed(1))}>Ambil dari pemutar</button></label>
            <label>Selesai<input type="number" min={0} step={0.1} placeholder={length.toFixed(1)} value={untilText} onChange={(e) => setUntil(e.target.value)} />
              <button onClick={() => setUntil(tapper.current!.currentTime.toFixed(1))}>Ambil dari pemutar</button></label>
          </div>
          <p>Durasi video: {(end - start).toFixed(1)} detik</p>
        </div>
      )}
      <label>Judul file di layar<input type="text" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <div className="row">
      <label>Ukuran <select value={wide ? 'w' : 't'} onChange={(e) => setWide(e.target.value === 'w')}><option value="t">9:16 (TikTok/Reels)</option><option value="w">16:9 (YouTube)</option></select></label>
      <label>Huruf <select value={font} onChange={(e) => setFont(e.target.value)}><option value="Consolas, monospace">Consolas</option><option value="'Courier New', monospace">Courier New</option><option value="'Times New Roman', serif">Times New Roman</option></select></label>
      <label>Warna cahaya <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} /></label>
      </div>
      <label>Kehalusan<select value={fps} onChange={(e) => setFps(Number(e.target.value))}><option value={30}>30 fps (render lebih cepat)</option><option value={60}>60 fps (lebih halus)</option></select></label>
      <label>Gambar latar (opsional) <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && setImage(URL.createObjectURL(e.target.files[0]))} /></label>
      <button className="main" onClick={download} disabled={done !== null}>{done === null ? 'Unduh MP4' : `Merender… ${Math.round((done / frames) * 100)}%`}</button>
      <p role="alert">{error}</p>
      </div>
      <div className="stage">
        <Player component={Lyrics} inputProps={props} durationInFrames={frames} fps={fps} compositionWidth={width} compositionHeight={height} style={{width: wide ? '100%' : 360, maxWidth: '100%', margin: 'auto'}} controls />
      </div>
    </>
  );
};
createRoot(document.getElementById('root')!).render(<App />);
