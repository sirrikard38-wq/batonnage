'use strict';
// Ogledna vina (izmišljene vinarije, iste kao u aplikaciji) i početne potkategorije.
const VINA = [
  ['posip', 'Pošip', 'Otok Vina', 'Dalmacija', 'bijelo', '#DDBB52'],
  ['malvazija', 'Malvazija', 'Podrum Kamen', 'Istra', 'bijelo', '#EAD27A'],
  ['grasevina', 'Graševina', 'Vinarija Brijeg', 'Slavonija', 'bijelo', '#CFC257'],
  ['plavac', 'Plavac mali', 'Kuća Rt', 'Dalmacija', 'crno', '#6B1426'],
  ['teran', 'Teran', 'Crvena Zemlja', 'Istra', 'crno', '#4C1033'],
  ['pjenusac', 'Pjenušac Brut', 'Podrum Kamen', 'Plešivica', 'pjenusavo', '#F0DE98'],
  ['babic', 'Babić', 'Kuća Rt', 'Dalmacija', 'crno', '#7D1D2C'],
  ['frankovka', 'Frankovka', 'Vinarija Brijeg', 'Slavonija', 'crno', '#96293F'],
  ['merlot', 'Merlot', 'Crvena Zemlja', 'Istra', 'crno', '#5A1526'],
  ['prosek', 'Prošek', 'Otok Vina', 'Dalmacija', 'desertno', '#B9721F'],
  ['grk', 'Grk', 'Otok Vina', 'Dalmacija', 'bijelo', '#E2C45E'],
  ['rose', 'Rosé', 'Vinarija Brijeg', 'Slavonija', 'rose', '#EE9A86'],
  ['muskat', 'Muškat žuti', 'Vinarija Brijeg', 'Slavonija', 'desertno', '#D29A3A'],
  ['tribidrag', 'Tribidrag', 'Kuća Rt', 'Dalmacija', 'crno', '#701A30'],
  ['zlahtina', 'Žlahtina', 'Podrum Kamen', 'Kvarner', 'bijelo', '#EBDD8E'],
  ['opol', 'Opol', 'Kuća Rt', 'Dalmacija', 'rose', '#E7806F'],
  ['pinot', 'Pinot crni', 'Podrum Kamen', 'Plešivica', 'crno', '#A03A4B'],
  ['skrlet', 'Škrlet', 'Vinarija Brijeg', 'Moslavina', 'bijelo', '#E5D06C'],
].map(([id, naziv, vinarija, regija, vrsta, boja]) => ({ id, naziv, vinarija, regija, vrsta, boja }));
const VINO = Object.fromEntries(VINA.map((v) => [v.id, v]));
const POCETNO = [
  { id: 'k1', ime: 'Bijelo', vina: ['posip', 'malvazija', 'grasevina'] },
  { id: 'k2', ime: 'Za roštilj', vina: ['plavac', 'teran'] },
  { id: 'k3', ime: 'Za zimu', vina: ['babic', 'frankovka', 'merlot', 'prosek'] },
  { id: 'k4', ime: 'Poklon', vina: ['pjenusac'] },
];
