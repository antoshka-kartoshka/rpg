import { SaveSystem, SLOTS } from '../systems/SaveSystem.js';
import { MenuUI } from './MenuUI.js';
import { SceneManager } from '../core/SceneManager.js';
import { el, clear } from './dom.js';
import { AudioManager } from '../audio/AudioManager.js';
import { formatTime } from '../utils/MathUtils.js';

const SLOT_RU = { auto: 'Автосохранение', 1: 'Слот 1', 2: 'Слот 2', 3: 'Слот 3' };

/** Панель сохранений: слоты, загрузка, сохранение, экспорт/импорт. */
export async function renderSaves(container, ctx) {
  clear(container);
  const list = await SaveSystem.list();
  container.appendChild(el('div', 'qi-desc', ctx.mode === 'load' ? 'Выберите сохранение для загрузки.' : 'Сохраните игру в слот. Автосохранение происходит после важных событий.'));
  for (const slot of SLOTS) {
    const meta = list[slot];
    const row = el('div', 'save-slot' + (meta ? '' : ' empty'));
    const info = el('div', 'ss-info');
    if (meta) {
      const mins = Math.floor(meta.playtime / 60);
      info.appendChild(el('div', 'ss-title', `${SLOT_RU[slot]} · ${meta.name}`));
      info.appendChild(el('div', 'ss-meta', `Уровень ${meta.level} · ранг ${meta.rank} · ${meta.mapName} · день ${meta.day}<br>В игре: ${mins} мин · ${new Date(meta.savedAt).toLocaleString('ru')}`));
    } else {
      info.appendChild(el('div', 'ss-title', `${SLOT_RU[slot]} — пусто`));
    }
    row.appendChild(info);
    const actions = el('div', 'ss-actions');
    if (meta) {
      const load = el('button', 'btn small primary', 'Загрузить');
      load.onclick = async () => {
        const r = await SaveSystem.load(slot);
        if (!r.ok) { ctx.toast(r.msg, 'red'); return; }
        AudioManager.sfx('ui_open');
        ctx.close();
        MenuUI.enterWorld(r.data, true);
      };
      actions.appendChild(load);
      const exp = el('button', 'btn small', 'Экспорт');
      exp.onclick = async () => {
        const json = await SaveSystem.exportJSON(slot);
        const blob = new Blob([json], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `eilaria_${slot}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        ctx.toast('Сохранение экспортировано', 'green');
      };
      actions.appendChild(exp);
      const del = el('button', 'btn small danger', 'Удалить');
      del.onclick = async () => { await SaveSystem.remove(slot); AudioManager.sfx('ui_close'); ctx.refresh(); };
      actions.appendChild(del);
    }
    if (slot !== 'auto' && SceneManager.world) {
      const save = el('button', 'btn small', 'Сохранить сюда');
      save.onclick = async () => { const r = await SaveSystem.save(slot); ctx.toast(r.ok ? 'Сохранено' : r.msg, r.ok ? 'green' : 'red'); ctx.refresh(); };
      actions.appendChild(save);
    }
    row.appendChild(actions);
    container.appendChild(row);
  }
  // импорт
  const imp = el('button', 'btn', 'Импорт из JSON…');
  imp.style.marginTop = '10px';
  const file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.style.display = 'none';
  file.onchange = async () => {
    const f = file.files[0];
    if (!f) return;
    const text = await f.text();
    const r = await SaveSystem.importJSON(text, '1');
    ctx.toast(r.ok ? 'Импортировано в слот 1' : r.msg, r.ok ? 'green' : 'red');
    ctx.refresh();
  };
  imp.onclick = () => file.click();
  container.appendChild(imp); container.appendChild(file);
}
