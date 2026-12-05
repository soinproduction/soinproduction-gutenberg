'use client';
import { createContext } from 'react';
import type { OutlineSource } from './outline.js';
export const SectionOutlineContext = createContext<OutlineSource | null>(null);
