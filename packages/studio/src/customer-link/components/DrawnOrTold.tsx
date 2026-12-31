'use client';
import { Component, type ReactNode } from 'react';

interface Props {
  readonly children: ReactNode;
  readonly onFailed: () => void;
}

/** What it holds may fail to be drawn, as a 3D does where the device gives it no graphics: the page stands, and is told. */
export class DrawnOrTold extends Component<Props, { readonly failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    console.error('The house in 3D could not be drawn', error);
    this.props.onFailed();
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
