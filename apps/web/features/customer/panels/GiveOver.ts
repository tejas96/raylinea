'use client';
import { later } from '../../shared';

/** To give many leads at once, from a list. */
export const GiveOver = later(() => import('./GivePanel').then((file) => file.GivePanel));
