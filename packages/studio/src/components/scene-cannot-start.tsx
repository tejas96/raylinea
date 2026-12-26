'use client';
import { Component, type ReactNode } from 'react';

/** three.js's words when the graphics chip gives no 3D context (WebGL off or refused). */
const NO_CONTEXT = /Error creating WebGL context/;

/**
 * A device whose graphics chip gives no 3D context makes the scene throw as it starts: the map's
 * words for a 3D that cannot start show in its place, and the rest of the page stands. Any other
 * error in the scene is no device's fault, and goes on up as it would without this.
 */
export class SceneCannotStart extends Component<
  { readonly fallback: ReactNode; readonly children: ReactNode },
  { readonly error: unknown }
> {
  override state: { readonly error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown): { error: unknown } {
    return { error };
  }

  override render(): ReactNode {
    const { error } = this.state;
    if (error === null) return this.props.children;
    if (error instanceof Error && NO_CONTEXT.test(error.message)) return this.props.fallback;
    throw error;
  }
}
