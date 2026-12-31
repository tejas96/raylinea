'use client';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';

/**
 * A 3D context the device took back (the app long in the background, the graphics chip reset) is
 * kept for its return, and the map is drawn again the moment it comes back — not on the next touch,
 * as a map drawn on demand would wait for.
 */
export function ContextKept() {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => event.preventDefault();
    const back = () => invalidate();
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', back);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', back);
    };
  }, [gl, invalidate]);
  return null;
}
