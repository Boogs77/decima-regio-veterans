/* Online leaderboard on Cloud Firestore through its REST API (no libraries). */
(function (root) {
'use strict';
const cfg = () => root.LEADERBOARD_CONFIG || {};
const online = () => !!(cfg().projectId && cfg().apiKey);
const base = () => 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg().projectId) + '/databases/(default)/documents';
const key = () => '?key=' + encodeURIComponent(cfg().apiKey);
const coll = () => cfg().collection || 'scores3';

async function post(url, body) {
  const res = await root.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('leaderboard ' + res.status);
  return res.json();
}
/* only the chosen name, the score, the stage reached (6 = game finished) and the character are sent */
const add = (name, score, level, hero) => post(base() + '/' + coll() + key(), { fields: {
  name: { stringValue: name }, score: { integerValue: String(score) }, level: { integerValue: String(level) }, hero: { stringValue: hero } } });
async function top(count = 10) {
  const rows = await post(base() + ':runQuery' + key(), { structuredQuery: {
    from: [{ collectionId: coll() }], orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }], limit: count } });
  return rows.filter(r => r.document).map(r => {
    const f = r.document.fields;
    return { name: String((f.name && f.name.stringValue) || '').slice(0, 10), score: Number(f.score && f.score.integerValue) || 0,
      level: Number(f.level && f.level.integerValue) || 1, hero: String((f.hero && f.hero.stringValue) || '') };
  });
}

root.Leaderboard = { online, add, top };
})(typeof window != 'undefined' ? window : globalThis);
