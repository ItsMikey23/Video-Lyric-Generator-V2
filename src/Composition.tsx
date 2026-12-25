import {AbsoluteFill, Composition, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export type Props = {title: string; subtitle: string; bg: string; color: string};
export const defaults: Props = {title: 'Judul Video Saya', subtitle: 'Tulis keterangan di sini', bg: '#0f172a', color: '#ffffff'};
export const video = {durationInFrames: 300, fps: 30, width: 1280, height: 720};

export const TitleCard: React.FC<Props> = ({title, subtitle, bg, color}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 200}, durationInFrames: 30});
  const sub = interpolate(frame, [20, 45], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const out = interpolate(frame, [270, 299], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: bg, color, justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: 80, fontFamily: 'Arial, sans-serif', overflowWrap: 'anywhere'}}>
      <div style={{opacity: out}}>
        <div style={{fontSize: 90, fontWeight: 700, opacity: enter, transform: `translateY(${(1 - enter) * 60}px)`}}>{title}</div>
        <div style={{fontSize: 40, marginTop: 24, opacity: sub}}>{subtitle}</div>
      </div>
    </AbsoluteFill>
  );
};

export const MyComposition = () => <Composition id="MyComp" component={TitleCard} defaultProps={defaults} {...video} />;
