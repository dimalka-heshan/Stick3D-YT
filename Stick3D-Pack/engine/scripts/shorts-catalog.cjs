const fs = require('node:fs');
const path = require('node:path');

const effects = {
  rain:'rain streaks storm wet weather', snow:'snowfall winter cold', mist:'fog haze clouds atmosphere',
  dust:'dust shafts room desert', fire:'flame heat', smoke:'plume smoke', sparks:'electric sparks',
  splash:'water impact splash', debris:'rubble burst', wind:'gust airflow', impact:'collision burst',
  motes:'floating particles ambient depth', embers:'glowing fire particles', magic:'fantasy glow',
  shockwave:'radial impact ring', wake:'water trail', caustics:'underwater glints', lensGlint:'light glints',
};

function catalog(engine, compiled) {
  const get = module => require(path.join(compiled, module));
  const entries = [];
  function add(kind, id, description, guide = 'docs/SHORTS_WORKFLOW.md') {
    entries.push({kind, id, description, guide});
  }
  const registry = get('hybridRegistry').parseHybridRegistry(JSON.parse(fs.readFileSync(path.join(engine,'public/hybrid/registry.json'),'utf8')));
  for (const a of registry.assets) add(a.type,a.id,`${a.name} ${a.description} (${a.license})`);
  for (const [id,a] of Object.entries(get('assetCatalog').ASSETS)) add('prop',id,`${a.label ?? id} ${a.category ?? ''}`.trim());
  for (const [id,e] of Object.entries(get('environments').ENVIRONMENTS)) add('environment',id,e.label);
  for (const id of get('worldBuilder').WORLD_BIOMES) add('biome',id,id.replaceAll('-',' '));
  for (const id of Object.keys(get('characterPresets').CHARACTERS)) add('cast',id,id);
  for (const id of Object.keys(get('acting').GESTURES)) add('gesture',id,id.replace(/([a-z])([A-Z])/g,'$1 $2'));
  for (const id of ['walk','fastWalk','run','sprint']) add('travel',id,`${id} root movement ground locomotion`);
  for (const [id,label] of Object.entries(effects)) add('effect',id,label);
  for (const id of Object.keys(get('cinematicLight').LIGHT_RIGS)) add('lighting',id,id.replace(/([a-z])([A-Z])/g,'$1 $2'));
  for (const id of Object.keys(get('colorGrading').COLOR_GRADING_PRESETS)) add('grade',id,id.replace(/([a-z])([A-Z])/g,'$1 $2'));
  add('concept','circuit','closed electrical circuit battery switch bulb current science engineering laboratory');
  return {entries,registry};
}

function search(entries, query, limit = 12, kind) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 30) throw new Error('Catalogue limit must be 1–30');
  const words = [...new Set(query.toLowerCase().match(/[a-z0-9]+/g) ?? [])];
  return entries.filter(e => !kind || e.kind === kind).map(e => {
    const id = e.id.toLowerCase(), terms = `${e.kind} ${id} ${e.description.toLowerCase()}`;
    const hits = words.reduce((n, word) => n + (id === word ? 5 : terms.includes(word) ? 1 : 0), 0);
    return {e, hits};
  }).filter(x => !words.length || x.hits).sort((a,b) => b.hits - a.hits || a.e.id.localeCompare(b.e.id))
    .slice(0, limit).map(x => x.e);
}

module.exports = {catalog,search};
