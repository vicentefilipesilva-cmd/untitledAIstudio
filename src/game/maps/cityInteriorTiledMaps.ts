import aiguemorteFerryman from './aiguemorte_ferryman.tiled.json';
import aiguemorteLamplighter from './aiguemorte_lamplighter.tiled.json';
import aiguemortePotter from './aiguemorte_potter.tiled.json';
import loireBoatman from './loire_boatman.tiled.json';
import loireScribe from './loire_scribe.tiled.json';
import loireSmith from './loire_smith.tiled.json';
import orleansCanal from './orleans_canal.tiled.json';
import orleansFlower from './orleans_flower.tiled.json';
import orleansScriptorium from './orleans_scriptorium.tiled.json';
import toursBaker from './tours_baker.tiled.json';
import toursBellkeeper from './tours_bellkeeper.tiled.json';
import toursTrader from './tours_trader.tiled.json';
import valDeLoireForge from './val_de_loire_forge.tiled.json';
import valDeLoireMarket from './val_de_loire_market.tiled.json';

export const CITY_INTERIOR_TILED_MAPS: Record<string, unknown> = {
  aiguemorte_ferryman: aiguemorteFerryman,
  aiguemorte_lamplighter: aiguemorteLamplighter,
  aiguemorte_potter: aiguemortePotter,
  loire_boatman: loireBoatman,
  loire_scribe: loireScribe,
  loire_smith: loireSmith,
  orleans_canal: orleansCanal,
  orleans_flower: orleansFlower,
  orleans_scriptorium: orleansScriptorium,
  tours_baker: toursBaker,
  tours_bellkeeper: toursBellkeeper,
  tours_trader: toursTrader,
  val_de_loire_forge: valDeLoireForge,
  val_de_loire_market: valDeLoireMarket
};
