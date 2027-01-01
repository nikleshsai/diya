import { useEffect, useState } from 'react';

export type InputEnvironmentMode = 'desktop' | 'touch' | 'kiosk';

export interface InputEnvironment {
  mode: InputEnvironmentMode;
  hasTouch: boolean;
  hasFinePointer: boolean;
  isHybrid: boolean;
  isPrimaryCoarse: boolean;
  isKiosk: boolean;
  viewportWidth: number;
}

function detectEnvironment(): InputEnvironment {
  if (typeof window === 'undefined') {
    return {
      mode: 'desktop',
      hasTouch: false,
      hasFinePointer: true,
      isHybrid: false,
      isPrimaryCoarse: false,
      isKiosk: false,
      viewportWidth: 1440,
    };
  }

  const width = window.innerWidth;
  const isPrimaryCoarse = window.matchMedia('(pointer: coarse)').matches;
  const anyCoarse = window.matchMedia('(any-pointer: coarse)').matches;
  const anyFine = window.matchMedia('(any-pointer: fine)').matches;
  const hasTouch = isPrimaryCoarse || anyCoarse || navigator.maxTouchPoints > 0;
  const hasFinePointer = anyFine || window.matchMedia('(pointer: fine)').matches;
  const isHybrid = hasTouch && hasFinePointer;

  // Large touchscreen kiosk: primary pointer is touch on a large landscape/tablet-plus screen.
  // Hybrid laptops with a fine primary pointer (mouse/trackpad) remain in 'desktop' mode.
  const isKiosk = isPrimaryCoarse && width >= 1024;
  const mode: InputEnvironmentMode = isKiosk ? 'kiosk' : isPrimaryCoarse ? 'touch' : 'desktop';

  return {
    mode,
    hasTouch,
    hasFinePointer,
    isHybrid,
    isPrimaryCoarse,
    isKiosk,
    viewportWidth: width,
  };
}

/**
 * Detects real hardware input capabilities (coarse vs fine pointers, hybrid touch+mouse,
 * and large-display touchscreen kiosk mode) without relying solely on screen width.
 */
export function useInputEnvironment(): InputEnvironment {
  const [env, setEnv] = useState<InputEnvironment>(() => detectEnvironment());

  useEffect(() => {
    const update = () => setEnv(detectEnvironment());

    const mqlCoarse = window.matchMedia('(pointer: coarse)');
    const mqlAnyCoarse = window.matchMedia('(any-pointer: coarse)');
    const mqlAnyFine = window.matchMedia('(any-pointer: fine)');

    window.addEventListener('resize', update);
    mqlCoarse.addEventListener('change', update);
    mqlAnyCoarse.addEventListener('change', update);
    mqlAnyFine.addEventListener('change', update);

    update();

    return () => {
      window.removeEventListener('resize', update);
      mqlCoarse.removeEventListener('change', update);
      mqlAnyCoarse.removeEventListener('change', update);
      mqlAnyFine.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.env = env.mode;
    root.dataset.touch = env.hasTouch ? 'true' : 'false';
    root.dataset.hybrid = env.isHybrid ? 'true' : 'false';
  }, [env.mode, env.hasTouch, env.isHybrid]);

  return env;
}
