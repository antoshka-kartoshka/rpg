/**
 * Валидация игровых данных. Невёрная конфигурация должна давать понятную
 * ошибку на старте, а не бесшумно ломать игру.
 */
const req = (obj, fields, label, errors) => {
  for (const f of fields) {
    if (obj[f] === undefined || obj[f] === null) errors.push(`${label}: отсутствует поле "${f}"`);
  }
};

export function validateAll(DB) {
  const errors = [];
  for (const it of Object.values(DB.items)) {
    req(it, ['id', 'name', 'category', 'rarity', 'desc'], `Предмет ${it.id}`, errors);
    if (it.category === 'potion' && !it.effect) errors.push(`Зелье ${it.id}: нет effect`);
    if (['weapon', 'focus', 'armor', 'accessory'].includes(it.category) && !it.slot) errors.push(`Экипировка ${it.id}: нет slot`);
  }
  for (const sp of Object.values(DB.spells)) {
    req(sp, ['id', 'name', 'element', 'manaCost', 'cooldown', 'desc', 'type'], `Заклинание ${sp.id}`, errors);
    if (sp.type === 'projectile' && (!sp.damage || !sp.projectileSpeed)) errors.push(`Заклинание ${sp.id}: снаряд без damage/projectileSpeed`);
  }
  for (const en of Object.values(DB.enemies)) {
    req(en, ['id', 'name', 'hp', 'atk', 'def', 'speed', 'xp', 'ai', 'attack'], `Враг ${en.id}`, errors);
  }
  for (const b of Object.values(DB.bosses)) {
    req(b, ['id', 'name', 'hp', 'atk', 'def', 'phases'], `Босс ${b.id}`, errors);
  }
  for (const npc of Object.values(DB.npcs)) {
    req(npc, ['id', 'name', 'role', 'dialogueId', 'schedule'], `NPC ${npc.id}`, errors);
    if (!DB.dialogues[npc.dialogueId]) errors.push(`NPC ${npc.id}: диалог "${npc.dialogueId}" не найден`);
  }
  for (const q of Object.values(DB.quests)) {
    req(q, ['id', 'title', 'category', 'objectives', 'rewards'], `Квест ${q.id}`, errors);
    for (const o of q.objectives ?? []) {
      if (!o.type) errors.push(`Квест ${q.id}: цель без type`);
      if (o.type === 'kill' && !DB.enemies[o.target] && !DB.bosses[o.target]) errors.push(`Квест ${q.id}: неизвестный враг "${o.target}"`);
      if ((o.type === 'collect' || o.type === 'have') && !DB.items[o.target]) errors.push(`Квест ${q.id}: неизвестный предмет "${o.target}"`);
      if (o.type === 'talk' && !DB.npcs[o.target]) errors.push(`Квест ${q.id}: неизвестный NPC "${o.target}"`);
      if ((o.type === 'visit' || o.type === 'interact') && o.map && !DB.locations[o.map]) errors.push(`Квест ${q.id}: неизвестная локация "${o.map}"`);
    }
  }
  for (const d of Object.values(DB.dialogues)) {
    if (!d.root || !d.nodes?.[d.root]) errors.push(`Диалог ${d.id}: нет корневого узла`);
    for (const [nid, node] of Object.entries(d.nodes ?? {})) {
      for (const c of node.choices ?? []) {
        if (c.next && !d.nodes[c.next]) errors.push(`Диалог ${d.id}/${nid}: choice.next "${c.next}" не существует`);
      }
      if (node.next && !d.nodes[node.next]) errors.push(`Диалог ${d.id}/${nid}: next "${node.next}" не существует`);
    }
  }
  for (const loc of Object.values(DB.locations)) {
    req(loc, ['id', 'name', 'type', 'map'], `Локация ${loc.id}`, errors);
    for (const ex of loc.exits ?? []) {
      if (!DB.locations[ex.to]) errors.push(`Локация ${loc.id}: выход в неизвестную локацию "${ex.to}"`);
    }
  }
  for (const shop of Object.values(DB.shops)) {
    for (const s of shop.stock ?? []) if (!DB.items[s.itemId]) errors.push(`Магазин ${shop.id}: неизвестный товар "${s.itemId}"`);
  }
  for (const r of Object.values(DB.recipes)) {
    if (!DB.items[r.result]) errors.push(`Рецепт ${r.id}: неизвестный результат "${r.result}"`);
    for (const c of r.components ?? []) if (!DB.items[c.itemId]) errors.push(`Рецепт ${r.id}: неизвестный компонент "${c.itemId}"`);
  }
  return errors;
}
