import { BG_IMAGE_BASE_64, loadGoogleFont } from '../../lib/utils';
import { ImageResponse } from 'next/og';
import { SembleLogoFull } from './SembleLogo';
import { VIOLET_BG_IMAGE_BASE_64 } from '../../lib/utils/violetBg';

interface Props {
  children: React.ReactElement;
  /** The app's RecapGlow, in hex: the renderer can't read theme vars or masks */
  tone?: 'violet';
}

const GLOWS = {
  violet: {
    image: VIOLET_BG_IMAGE_BASE_64,
    line: 'linear-gradient(to right, rgba(151, 117, 250, 0) 35%, rgba(151, 117, 250, 0.75) 75%, rgba(151, 117, 250, 0))',
    // Top-right, away from the logo and author handle for contrast
    wash: 'radial-gradient(circle at 100% 0%, rgba(177, 151, 252, 0.6), rgba(177, 151, 252, 0.35) 25%, rgba(177, 151, 252, 0) 60%)',
  },
};

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default async function OpenGraphCard(props: Props) {
  const glow = props.tone && GLOWS[props.tone];

  return new ImageResponse(
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundImage: glow
          ? `${glow.wash}, url(${glow.image})`
          : `url(${BG_IMAGE_BASE_64})`,
        backgroundSize: `${size.width} ${size.height}`,
        backgroundPosition: 'top left',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        padding: '30px',
        fontFamily: 'Hanken Grotesk',
      }}
    >
      {glow && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 12,
            right: 12,
            height: 3,
            backgroundImage: glow.line,
          }}
        />
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          width: '100%',
        }}
      >
        <SembleLogoFull width={170} />
      </div>

      {props.children}
    </div>,
    {
      fonts: [
        {
          name: 'Hanken Grotesk',
          data: await loadGoogleFont('Hanken Grotesk'),
          style: 'normal',
        },
      ],
    },
  );
}
