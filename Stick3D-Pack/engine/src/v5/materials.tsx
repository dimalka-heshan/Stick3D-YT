import React, {createContext, useContext, useEffect, useMemo} from 'react';
import {useLoader} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {SRGBColorSpace, TextureLoader} from 'three';

export type Palette = {ink: string; skin: string; body: string; accent: string; shoe: string; hair: string};
export const DEFAULT_PALETTE: Palette = {ink:'#111629',skin:'#f4d6b7',body:'#ef862c',accent:'#73e5d0',shoe:'#182238',hair:'#182238'};
const Materials = createContext(DEFAULT_PALETTE);
export const MaterialPalette: React.FC<React.PropsWithChildren<{value?: Partial<Palette>}>> = ({value,children}) =>
  <Materials.Provider value={{...DEFAULT_PALETTE,...value}}>{children}</Materials.Provider>;
export const usePalette = () => useContext(Materials);

/** Suspense blocks ThreeCanvas until loaded; loader failures propagate. Own only the clone. */
export function useLocalTexture(publicPath: string) {
  if(!publicPath || /^(https?:|\/|[A-Za-z]:)|(^|\/)\.\.(\/|$)/.test(publicPath)) throw new Error('Texture must be a relative public asset path');
  const source=useLoader(TextureLoader,staticFile(publicPath));
  const texture=useMemo(()=>{const t=source.clone();t.colorSpace=SRGBColorSpace;t.needsUpdate=true;return t;},[source]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return texture;
}
