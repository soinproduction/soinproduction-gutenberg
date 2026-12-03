'use client';
import { createContext } from 'react';
export const ModalContext = createContext<(id: number, plan?: string) => void>(() => {});
/** A widget can consume the host's modal presentation without duplicating its form. */
export const ModalPresentationContext = createContext<{ inModal: boolean; plan?: string }>({ inModal: false });
