export const MONOCHROME_MODE = true;

export const CANONICAL_HUMAN_HEIGHT_PX = 300;

export const CANONICAL_HEIGHT_PX = {
  human: CANONICAL_HUMAN_HEIGHT_PX,
  car: 230,
  scooter: 185,
  bicycle: 195,
  dog: 110,
  cafe: 720,
  apartment: 900,
  house: 640,
  tree: 520,
  streetlamp: 460,
} as const;

export function getCanonicalScale(assetHeightPx: number, targetHeightPx: number): number {
  if (!Number.isFinite(assetHeightPx) || assetHeightPx <= 0) return 1;
  return targetHeightPx / assetHeightPx;
}

export function resolveInkPalette(timeOfDay: 'day' | 'sunset' | 'night') {
  const isNight = timeOfDay === 'night';
  if (MONOCHROME_MODE) {
    return {
      ink: isNight ? '#F2F2F7' : '#1D1D1F',
      inkMuted: isNight ? '#8E8E93' : '#48484A',
      frontFill: isNight ? '#242428' : '#FFFFFF',
      rearFill: isNight ? '#19191C' : '#EFEFF4',
      glow: isNight ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.42)',
      windowGlow: isNight ? '#E5E5EA' : '#F5F5F7',
      rainStroke: isNight ? 'rgba(242, 242, 247, 0.45)' : 'rgba(60, 60, 67, 0.45)',
      captionHighlight: isNight ? '#FFFFFF' : '#1D1D1F',
      blushFill: isNight ? 'rgba(242, 242, 247, 0.14)' : 'rgba(29, 29, 31, 0.12)',
      tearFill: isNight ? '#AEAEB2' : '#8E8E93',
      angerStroke: isNight ? '#F2F2F7' : '#1D1D1F',
      leafColors: ['#6E6E73', '#8E8E93', '#48484A'] as const,
      sunBacking: '#FFFFFF',
      skyGradient: isNight
        ? 'linear-gradient(180deg, #161618 0%, #242428 78%)'
        : timeOfDay === 'sunset'
          ? 'linear-gradient(180deg, #DCDFE4 0%, #F0F0F4 52%, #FBFBFD 84%)'
          : 'linear-gradient(180deg, #EAECEF 0%, #F5F5F7 54%, #FBFBFD 84%)',
      horizonColor: isNight ? '#202024' : timeOfDay === 'sunset' ? '#D5D5DA' : '#E5E5EA',
      sunBloom: isNight
        ? 'none'
        : 'radial-gradient(circle at 75% 25%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 70%)',
    };
  }
  return {
    ink: isNight ? '#F2F2F7' : '#1D1D1F',
    inkMuted: isNight ? '#8E8E93' : '#48484A',
    frontFill: isNight ? '#242428' : '#FFFFFF',
    rearFill: isNight ? '#19191C' : '#EFEFF4',
    glow: 'rgba(255, 214, 10, 0.36)',
    windowGlow: '#FFE58F',
    rainStroke: '#5AC8FA',
    captionHighlight: '#007AFF',
    blushFill: '#FF8A80',
    tearFill: '#5AC8FA',
    angerStroke: '#FF3B30',
    leafColors: ['#D99B26', '#7D9B76', '#8E8E93'] as const,
    sunBacking: '#FFF0A8',
    skyGradient: isNight
      ? 'linear-gradient(180deg, #161618 0%, #242428 78%)'
      : timeOfDay === 'sunset'
        ? 'linear-gradient(180deg, #FDEBD6 0%, #FFF7EC 52%, #FBFBFD 84%)'
        : 'linear-gradient(180deg, #EAF2FB 0%, #F5F8FC 54%, #FBFBFD 84%)',
    horizonColor: isNight ? '#202024' : timeOfDay === 'sunset' ? '#F3E6D8' : '#E5EBF2',
    sunBloom:
      timeOfDay === 'sunset'
        ? 'radial-gradient(circle at 75% 25%, rgba(255,179,71,0.26) 0%, rgba(255,179,71,0) 70%)'
        : 'radial-gradient(circle at 75% 25%, rgba(255,224,130,0.24) 0%, rgba(255,224,130,0) 70%)',
  };
}

export const APPLE_THEME = {
  colors: {
    canvas: '#FBFBFD',
    canvasMuted: '#F5F5F7',
    surface: '#FFFFFF',
    surfaceGlass: 'rgba(255, 255, 255, 0.82)',
    ink: '#1D1D1F',
    inkSecondary: '#6E6E73',
    hairline: 'rgba(0, 0, 0, 0.08)',
    shadowColor: 'rgba(0, 0, 0, 0.08)',
    groundLine: 'rgba(29, 29, 31, 0.14)',
    groundFill: '#EFEFF2',
    skyDayTop: '#F7F9FC',
    skyDayBottom: '#FBFBFD',
    skySunsetTop: '#FFF3E6',
    skySunsetBottom: '#FBFBFD',
    skyNightTop: '#1C1C1E',
    skyNightBottom: '#2C2C2E',
    accents: {
      blue: '#007AFF',
      orange: '#FF9500',
      sky: '#5AC8FA',
      red: '#FF3B30',
      green: '#34C759',
      yellow: '#FFD60A',
      cheekPink: '#FF8A80',
    },
  },
  radii: {
    sm: 12,
    md: 18,
    lg: 24,
    xl: 32,
    pill: 9999,
  },
  shadows: {
    card: '0 14px 36px rgba(0, 0, 0, 0.07), 0 2px 8px rgba(0, 0, 0, 0.04)',
    floating: '0 20px 48px rgba(0, 0, 0, 0.10)',
    pill: '0 8px 24px rgba(0, 0, 0, 0.08)',
  },
  typography: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", "Inter", "Segoe UI", sans-serif',
    headingWeight: 700,
    bodyWeight: 500,
  },
  safeZones: {
    story16x9: { top: 56, bottom: 72, horizontal: 80 },
    short9x16: { top: 180, bottom: 260, horizontal: 56 },
  },
} as const;
