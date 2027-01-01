'use client';
import { useInsertionEffect, useState } from 'react';
import { CameraFraming, type FramingInputs } from '../components/camera-framing';

/**
 * The camera's framing for the rig's life, fed the inputs of the render React committed: each
 * frame and each reset reads them, never a render repeated or thrown away.
 */
export function useCameraFraming(inputs: FramingInputs): CameraFraming {
  const [framing] = useState(() => new CameraFraming(inputs));
  useInsertionEffect(() => {
    framing.inputs = inputs;
  });
  return framing;
}
