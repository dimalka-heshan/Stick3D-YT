import React from 'react';
import {DirectedFilm} from '../v5/DirectedProduction';
import {releaseProduction} from '../v5/releaseProduction';
const preview=releaseProduction('ReleaseV5Preview'),standard=releaseProduction('ReleaseV5Standard'),cinematic=releaseProduction('ReleaseV5Cinematic');
export const ReleaseV5Preview=()=> <DirectedFilm spec={preview}/>;
export const ReleaseV5Standard=()=> <DirectedFilm spec={standard}/>;
export const ReleaseV5Cinematic=()=> <DirectedFilm spec={cinematic}/>;
