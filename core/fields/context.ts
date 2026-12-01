'use client';
import { createContext, useContext } from 'react';
import type { Scope } from './render.js';

/** Shared by field controls and the small view-specific JSX wrapper. */
export const FieldContext = createContext<Scope>({ schema: [], value: {}, site: {} });
export const useFieldScope = () => useContext(FieldContext);
