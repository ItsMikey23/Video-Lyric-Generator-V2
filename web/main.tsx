import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {renderMediaOnWeb} from '@remotion/web-renderer';
import {TitleCard, defaults, video, Props} from '../src/Composition';

const App = () => {
  const [p, setP] = useState<Props>(defaults);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [error, setError] = useState('');
  const field = (key: keyof Props, label: string, type = 'text') => (
    <label>{label}<br /><input type={type} maxLength={120} value={p[key]} onChange={(e) => setP({...p, [key]: e.target.value})} /></label>
  );
  const download = async () => {
    setBusy(true); setError(''); setDone(0);
    try {
      const {getBlob} = await renderMediaOnWeb({
        composition: {id: 'MyComp', component: TitleCard, ...video},
        inputProps: p,
        licenseKey: 'free-license',
        onProgress: ({renderedFrames}) => setDone(renderedFrames),
      });
      const url = URL.createObjectURL(await getBlob());
      Object.assign(document.createElement('a'), {href: url, download: 'video.mp4'}).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      setError('Gagal membuat video: ' + (e as Error).message);
    }
    setBusy(false);
  };
  return (
    <>
      <h1>Pembuat Video</h1>
      <Player component={TitleCard} inputProps={p} durationInFrames={video.durationInFrames} fps={video.fps} compositionWidth={video.width} compositionHeight={video.height} style={{width: '100%'}} controls loop />
      {field('title', 'Judul')}
      {field('subtitle', 'Keterangan')}
      {field('bg', 'Warna latar', 'color')}
      {field('color', 'Warna teks', 'color')}
      <button onClick={download} disabled={busy}>{busy ? `Merender… ${Math.round((done / video.durationInFrames) * 100)}%` : 'Unduh MP4'}</button>
      <p role="alert">{error}</p>
    </>
  );
};
createRoot(document.getElementById('root')!).render(<App />);
