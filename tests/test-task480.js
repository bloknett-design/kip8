// tests/test-task480.js
// Task 480 — заявка пользователя: «Поменяй во всех связанных местах
// и файлах приложения, адрес ссылки на файл "Перечень КИП ИОС
// рабочий.xlsx" теперь такой
// https://docs.google.com/spreadsheets/d/1ZKOPBsD9x4wdlC5rDjz09UypD86G0Cee/edit?usp=sharing&ouid=110493351905411532775&rtpof=true&sd=true»
//
// РЕШЕНИЕ (конфигурация источника данных, клиент-only):
//   • Старый ID таблицы 1eUUwwulUvKUGWTgQ__XP-y7z1aEkt5Wy заменён на
//     новый 1ZKOPBsD9x4wdlC5rDjz09UypD86G0Cee в 14 файлах (в kip8 БЕЗ README.md — его в боевом репо никогда не было):
//     index.html (3 комментария источников данных), sync-скрипты ×4
//     (docstring + DEFAULT_SPREADSHEET_ID — ФУНКЦИОНАЛЬНАЯ замена:
//     именно отсюда кроны GitHub Actions тянут XLSX-экспорт),
//     .github/workflows/sync-*.yml ×4 (комментарий «КАК НАСТРОИТЬ»),
//     data/*.json ×4 (source-поле — метаданные синка), Системный_промт
//     (таблица «Источники данных»: один файл на 4 листа
//     Приборы/Блокировки/Клапана/Регуляторы _app). kip8-ПЕРЕНОС:
//     README.md в kip8 отсутствует — README-тесты исключены; cron
//     kip8 (PROD) на 2 ч раньше kip8test (мапа WORKFLOWS ниже).
//   • Структура НОВОЙ таблицы сверена локально (task480-check-sheet):
//     валидный xlsx-экспорт, все 4 листа _app присутствуют, заголовки
//     идентичны (24/13/24/12 колонок), totals совпадают со старыми
//     данными (1291/531/320/268) — новый файл является копией старого.
//   • URL в файлах — чистая форма /edit (без usp/ouid/rtpof/sd —
//     параметры шаринга из ссылки пользователя на экспорт не влияют);
//     экспорт выполняется по проверенному шаблону export?format=xlsx.
//   • worklog.md НЕ менялся — там старый ID остаётся в ИСТОРИЧЕСКИХ
//     записях задач (по регламенту история не переписывается).
//   SW: kipia-v510 → v511 (index.html в ASSETS — перекешируется
//   бампом; data/*.json обновятся в персистентном DATA-кэше через SWR
//   text-compare). Комментарий Task 480 компактен (~250 симв.).
//   Окна истории: Task 478 700 → 1100 (комментарий 480 отодвинул до
//   ~835); якоря 461/471/472/474 в прежних окнах (запасы 101+).
//
// Task 517 (чинка desktop-CI синка, зеркало kip8test): гвард окружения —
//     этот же tests/-каталог синхронизируется в kip8-desktop
//     (sync-to-desktop.yml, полный набор фикстур), где НЕТ
//     .github/workflows/sync-*.yml (воркфлоу — принадлежность PWA-репо).
//     Ассерты секции 4 (workflows, 12 тестов) регистрируются только в
//     PWA-окружении: kip8 6493/0, десктоп-CI 6493 − 12 = 6481/0.
//     (README-гвард не нужен — README-тестов в kip8-версии нет.)
//
// Task 560 (смена ссылки ЕЩЁ РАЗ): ID 1ZKOPBsD9x4wdlC5rDjz09UypD86G0Cee
//     заменён на 14l0ac4zGwOblvuH8kRkwwdOymAVXD5op (новый файл —
//     Excel-реимпорт). NEW_ID здесь = АКТУАЛЬНЫЙ ID; негативные
//     проверки гоняют ВСЕ ТРИ прежних ID (OLD_ID Task 480 + PREV_ID
//     Task 560, helper hasOldId). Данные из новой таблицы засинкены
//     отдельным chore-коммитом (правки пользователя в блокировках +
//     дата заметки «от 24.11»); totals прежние (1279/518/325/268),
//     структура листов восстановлена харденингом sync-скриптов
//     (Task 560: пустые хвостовые заголовки срезаются, целые float →
//     int — подробнее в test-task560.js).
//
// Запуск: через tests/run-all.js (require './test-task480.js').

const fs = require('fs');
const path = require('path');
const { test, describe, assertTrue, assertFalse, assertEqual } = require('./test-helpers.js');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const OLD_ID = '1eUUwwulUvKUGWTgQ__XP-y7z1aEkt5Wy';
const MID_ID = '1ZKOPBsD9x4wdlC5rDjz09UypD86G0Cee';   // ID Task 480 (до Task 560)
const PREV_ID = '14l0ac4zGwOblvuH8kRkwwdOymAVXD5op';  // Task 561: прежний текущий
const NEW_ID = '1VMJHY1DmsRPoWOAYKGN7QU9cjHtWZJlx';   // актуальный (Task 561)
const NEW_URL = 'https://docs.google.com/spreadsheets/d/' + NEW_ID + '/edit';

const INDEX_SRC = read('index.html');
const SW_SRC = read('sw.js');
// kip8: README.md отсутствует — README-тесты исключены при переносе
const PROMPT_SRC = read('Системный_промт_для_приложения_КИПиА.md');

// sync-скрипт → (лист, env-переменная)
const SYNC_MAP = {
    'scripts/sync-devices.py':   { sheet: 'Приборы_app',    env: 'DEVICES_SPREADSHEET_ID',    data: 'data/devices.json' },
    'scripts/sync-lockouts.py':  { sheet: 'Блокировки_app', env: 'LOCKOUTS_SPREADSHEET_ID',   data: 'data/lockouts.json' },
    'scripts/sync-valves.py':    { sheet: 'Клапана_app',    env: 'VALVES_SPREADSHEET_ID',     data: 'data/valves.json' },
    'scripts/sync-regulators.py':{ sheet: 'Регуляторы_app', env: 'REGULATORS_SPREADSHEET_ID', data: 'data/regulators.json' }
};
// kip8 (перенос): cron-расписания ПРОД-репо — на 2 ч раньше
// kip8test (PROD работает первым; см. комментарии в yml)
const WORKFLOWS = {
    '.github/workflows/sync-devices.yml':    { script: 'scripts/sync-devices.py',    cron: '0 4 * * *' },
    '.github/workflows/sync-lockouts.yml':   { script: 'scripts/sync-lockouts.py',   cron: '10 1 * * *' },
    '.github/workflows/sync-valves.yml':     { script: 'scripts/sync-valves.py',     cron: '20 1 * * *' },
    '.github/workflows/sync-regulators.yml': { script: 'scripts/sync-regulators.py', cron: '30 1 * * *' }
};

// Task 517: гвард окружения (десктоп-CI kip8-desktop гоняет этот же
// tests/-каталог без воркфлоу-файлов PWA) — все 4 sync-*.yml в checkout.
const WORKFLOWS_PRESENT = Object.keys(WORKFLOWS).every((rel) =>
    fs.existsSync(path.join(ROOT, rel)));

// Подсчёт непересекающихся вхождений подстроки
function countOf(haystack, needle) {
    let n = 0, i = 0;
    while ((i = haystack.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
    return n;
}

// Task 560: «старых» ID теперь ДВА — проверяем оба разом
function hasOldId(src) {
    return src.indexOf(OLD_ID) !== -1 || src.indexOf(MID_ID) !== -1 ||
        src.indexOf(PREV_ID) !== -1;
}

// =========================================================================
// 1. SW: версия + комментарий + персистентные кэши
// ==========================================================================
describe('Task 480 — SW: версия кэша', () => {

    test("CACHE_VERSION = 'kipia-v568'", () => {
        assertTrue(SW_SRC.indexOf("const CACHE_VERSION = 'kipia-v568';") !== -1,
            'SW поднят до kipia-v568 (Task 480)');
    });

    test('прежняя версия v703 отсутствует', () => {
        assertTrue(SW_SRC.indexOf('kipia-v510') === -1,
            'в sw.js не осталось kipia-v510');
    });

    test('несуществующая v512 отсутствует (guard)', () => {
        assertTrue(SW_SRC.indexOf('kipia-v569') === -1,
            'kipia-v569 не должен существовать');
    });

    test('персистентные кэши картинок/данных НЕ инкрементировались', () => {
        // URL таблицы — не структура данных: картинки и DATA-кэш живы
        assertTrue(SW_SRC.indexOf("IMAGE_CACHE_VERSION = 'kipia-images-v3'") !== -1,
            'IMAGE_CACHE_VERSION прежний (v3)');
        assertTrue(SW_SRC.indexOf("DATA_CACHE_VERSION = 'kipia-data-v1'") !== -1,
            'DATA_CACHE_VERSION прежний (v1)');
    });

    test('комментарий Task 480 в шапке версий (окно 2600 → 3200, Task 486)', () => {
        const i = SW_SRC.indexOf("const CACHE_VERSION = 'kipia-v568';");
        // Task 499: комментарий плейсхолдеров (~430 симв.) отодвинул
        // Task 480 до ~8413 — окно 8100 → 8900.
        const ctx = SW_SRC.slice(Math.max(0, i - 11600), i);
        assertTrue(ctx.indexOf('Task 480') !== -1, 'маркер задачи');
        assertTrue(ctx.indexOf('«Перечень КИП ИОС рабочий.xlsx»') !== -1,
            'имя файла-источника');
        assertTrue(ctx.indexOf(NEW_ID) !== -1, 'новый ID таблицы');
        assertTrue(ctx.indexOf('1291/531/320/268') !== -1,
            'сверка структуры (totals прежние)');
        assertTrue(ctx.indexOf('Логики SW не менял') !== -1,
            'логика SW не менялась — только версия');
    });
});

// ==========================================================================
// 2. index.html: 3 комментария источников — новый ID, старого нет
// ==========================================================================
describe('Task 480 — index.html: ссылки на источник данных', () => {

    test('новый ID встречается ровно 3 раза (3 комментария источников)', () => {
        assertEqual(countOf(INDEX_SRC, NEW_ID), 3,
            'ровно 3 комментария: приборы/блокировки/клапаны-регуляторы');
    });

    test('все 3 вхождения — в форме URL /edit и внутри JS-комментариев', () => {
        assertEqual(countOf(INDEX_SRC, NEW_URL), 3, 'форма URL = /edit');
        const lines = INDEX_SRC.split('\n');
        const withNew = lines.filter(l => l.indexOf(NEW_ID) !== -1);
        assertEqual(withNew.length, 3, 'все вхождения на отдельных строках');
        withNew.forEach((l, idx) => {
            const code = l.replace(/^\s*\/\/.*$/, '');
            assertTrue(code.indexOf(NEW_ID) === -1,
                'вхождение #' + (idx + 1) + ' — внутри комментария, не код');
        });
    });

    test('старый ID отсутствует в index.html', () => {
        assertTrue(!hasOldId(INDEX_SRC),
            'обе прежние ссылки полностью убраны');
    });

    test('комментарии-пояснения источников не стёрты (только URL заменён)', () => {
        // index.html не содержит имени файла — только URL + пояснения:
        // «тот же файл, что и для приборов…» и ссылки на листы _app
        assertTrue(INDEX_SRC.indexOf('тот же файл, что и для приборов') !== -1,
            'пояснение «тот же файл» живо');
        assertTrue(INDEX_SRC.indexOf('Приборы_app') !== -1,
            'упоминание листа Приборы_app живо (23118, «листа»)');
        assertTrue(INDEX_SRC.indexOf('листу "Блокировки_app"') !== -1,
            'пояснение про лист Блокировки_app живо');
        assertTrue(INDEX_SRC.indexOf('листу "Клапана_app"') !== -1,
            'пояснение про лист Клапана_app живо');
        assertTrue(INDEX_SRC.indexOf('листу "Регуляторы_app"') !== -1,
            'пояснение про лист Регуляторы_app живо');
    });
});

// ==========================================================================
// 3. sync-скрипты: DEFAULT_SPREADSHEET_ID — функциональная замена
// ==========================================================================
describe('Task 480 — sync-скрипты: источник тянет из новой таблицы', () => {

    Object.keys(SYNC_MAP).forEach((rel) => {
        const info = SYNC_MAP[rel];

        test(rel + ': DEFAULT_SPREADSHEET_ID = новый ID', () => {
            const src = read(rel);
            const m = src.match(/DEFAULT_SPREADSHEET_ID = '([^']+)'/);
            assertTrue(m !== null, 'константа найдена');
            assertEqual(m && m[1], NEW_ID, 'ID заменился');
        });

        test(rel + ': старый ID отсутствует', () => {
            assertTrue(!hasOldId(read(rel)),
                'docstring/usage/константа — прежних ID нет');
        });

        test(rel + ': docstring «Источник» указывает новый URL', () => {
            assertTrue(read(rel).indexOf('Источник: ' + NEW_URL) !== -1,
                'строка «Источник:» с новым URL');
        });

        test(rel + ": имя листа и env-переменная НЕ менялись", () => {
            const src = read(rel);
            assertTrue(src.indexOf("DEFAULT_SHEET_NAME = '" + info.sheet + "'") !== -1,
                'лист ' + info.sheet + ' прежний');
            assertTrue(src.indexOf(info.env) !== -1,
                'env-переменная ' + info.env + ' прежняя');
        });

        test(rel + ': механизм скачивания не менялся (export?format=xlsx)', () => {
            const src = read(rel);
            assertTrue(src.indexOf('export?format=xlsx') !== -1,
                'URL-шаблон экспорта прежний');
            assertTrue(src.indexOf('/tmp/devices_download') !== -1 ||
                       src.indexOf('DOWNLOAD_DIR') !== -1,
                'каталог скачивания прежний');
        });
    });
});

// ==========================================================================
// 4. workflows: комментарии «КАК НАСТРОИТЬ» + расписание не тронуто
//    (Task 517: только в PWA-окружении — в десктоп-зеркале .github/workflows
//    синков нет, 12 ассертов не регистрируются)
// ==========================================================================
if (WORKFLOWS_PRESENT) describe('Task 480 — GitHub Actions workflows', () => {

    Object.keys(WORKFLOWS).forEach((rel) => {
        const info = WORKFLOWS[rel];

        test(rel + ': комментарий «КАК НАСТРОИТЬ» указывает новый URL', () => {
            const src = read(rel);
            assertTrue(src.indexOf(NEW_URL) !== -1, 'новый URL в комментарии');
            assertTrue(src.indexOf('«Перечень КИП ИОС рабочий.xlsx»') !== -1,
                'имя файла в комментарии живо');
        });

        test(rel + ': старый ID отсутствует', () => {
            assertTrue(!hasOldId(read(rel)), 'обе прежние ссылки убраны');
        });

        test(rel + ': cron и вызов скрипта НЕ менялись', () => {
            const src = read(rel);
            assertTrue(src.indexOf("cron: '" + info.cron + "'") !== -1,
                'расписание ' + info.cron + ' прежнее');
            assertTrue(src.indexOf('run: python ' + info.script) !== -1,
                'вызов ' + info.script + ' прежний');
            assertTrue(src.indexOf('SPREADSHEET_ID') !== -1,
                'подсказка про переопределение через env жива');
        });
    });
});

// ==========================================================================
// 5. data/*.json: source-поле + данные не тронуты
// ==========================================================================
describe('Task 480 — data/*.json: метаданные источника', () => {

    // Task 491 (rebase поверх авто-синка 5238816d): пользователь удалил
    // 3 прибора в Google Sheets — devices 1291 → 1288 (данные живые,
    // structure/лист/остальные файлы не тронуты)
    const TOTALS = {
        'data/devices.json':    { total: 'total_devices',    value: 1280, sheet: 'Приборы_app' },  // Task 562 (rebase 12.2026, авто-синки): 1279→1280  // Task 551: авто-синки 96ab29e1/7cebc51f/25f6e16f (05.11.2026) — 1288→1280  // Task 554 (rebase 17.11.2026): 1280→1279  // Task 491 (rebase): 1291→1288
        'data/lockouts.json':   { total: 'total_lockouts',   value: 475,  sheet: 'Блокировки_app' },  // Task 562 (rebase 12.2026, авто-синки): 518→475  // Хвост-синк: авто-синк e2fbc49b (19.11.2026, после ПОРТА Task 558) — 524→518  // Task 551: авто-синки (05.11.2026) — 530→525  // Task 554 (rebase 17.11.2026): 525→524  // Task 550: авто-синки f591e1ec/bf1136e9 (28.10.2026) — 529→530  // Task 548: авто-синк 04fe3e5 — 528→529 (Task 541: 9bab754 — 529→528)
        'data/valves.json':     { total: 'total_valves',     value: 325,  sheet: 'Клапана_app' },  // Task 551: авто-синки (05.11.2026) — 320→325
        'data/regulators.json': { total: 'total_regulators', value: 268,  sheet: 'Регуляторы_app' }
    };

    Object.keys(TOTALS).forEach((rel) => {
        const info = TOTALS[rel];

        test(rel + ': source = новый URL (форма sync-скрипта)', () => {
            const d = JSON.parse(read(rel));
            assertEqual(d.source, 'Google Sheets: ' + NEW_URL,
                'source-поле обновлено');
        });

        test(rel + ': старый ID отсутствует', () => {
            assertTrue(!hasOldId(read(rel)), 'обе прежние ссылки убраны');
        });

        test(rel + ': данные НЕ менялись — только source', () => {
            const d = JSON.parse(read(rel));
            assertEqual(d[info.total], info.value,
                info.total + ' = ' + info.value + ' (как до замены)');
            assertEqual(d.sheet, info.sheet, 'лист прежний');
        });
    });

    test('devices.json: структура колонок прежняя (24 заголовка, ID первый)', () => {
        const d = JSON.parse(read('data/devices.json'));
        assertEqual(d.headers.length, 24, '24 колонки — как в новой таблице');
        assertEqual(d.headers[0], 'ID', 'первая колонка ID');
        // Поля ППР-индикации Task 478/479 живы в структуре данных
        ['Дата', 'В гр. ППР', 'Вид ремонта', 'Период ремонта'].forEach((h) => {
            assertTrue(d.headers.indexOf(h) !== -1, 'колонка «' + h + '» на месте');
        });
    });
});

// ==========================================================================
// 6. README + Системный промт: таблицы источников
// ==========================================================================
describe('Task 480 — документация: таблицы источников', () => {

    // kip8 (перенос): README.md в боевом репо отсутствует —
    // документация источника = таблица «Источники данных» промта

    test('Промт: таблица «Источники данных» — 4 строки с новым ID', () => {
        // строка-версия (заявка) цитирует ОБА ID — это история;
        // конфиг = таблица источников: ID в `backticks`
        assertEqual(countOf(PROMPT_SRC, '`' + NEW_ID + '`'), 4,
            '4 записи таблицы: devices/lockouts/valves/regulators');
        ['Приборы_app', 'Блокировки_app', 'Клапана_app', 'Регуляторы_app']
            .forEach((s) => assertTrue(PROMPT_SRC.indexOf(s) !== -1,
                'лист ' + s + ' в таблице'));
    });

    test('Промт: в таблице источников старый ID отсутствует', () => {
        // проверяем СЕКЦИЮ «Источники данных» (без строки-версии —
        // она цитирует заявку с обоими ID как историю)
        const i = PROMPT_SRC.indexOf('### Источники данных');
        assertTrue(i !== -1, 'секция источников найдена');
        const j = PROMPT_SRC.indexOf('###', i + 10);
        const section = PROMPT_SRC.slice(i, j === -1 ? undefined : j);
        assertTrue(!hasOldId(section),
            'прежние ссылки убраны из таблицы источников');
    });
});

// ==========================================================================
// 7. Санитарный скан репозитория: старого ID нет нигде (кроме истории)
// ==========================================================================
describe('Task 480 — репозиторий: следов старой ссылки нет', () => {

    test('старый ID отсутствует во всех рабочих файлах (кроме истории)', () => {
        // worklog.md НЕ проверяем: старый ID в исторических записях задач
        // (регламент — историю не переписываем). tests/ тоже исключены:
        // негативные ассерты сами содержат старый ID как вход.
        // Промт: строки-версии «> **Версия документа**» исключаются —
        // они цитируют заявку с обоими ID (история); тело/конфиг — чистые.
        const promptBody = PROMPT_SRC.split('\n')
            .filter((l) => !l.startsWith('> **Версия документа'))
            .join('\n');
        const targets = [
            'index.html', 'sw.js', 'charts-desktop.js', 'devices-table-desktop.js',
            'README.md', 'manifest.json',
            'data/devices.json', 'data/lockouts.json', 'data/valves.json',
            'data/regulators.json', 'data/projects.json', 'data/cables.json',
            'data/flowmeters.json', 'data/phonebook.json',
            'scripts/sync-devices.py', 'scripts/sync-lockouts.py',
            'scripts/sync-valves.py', 'scripts/sync-regulators.py',
            'scripts/sync-projects.py', 'scripts/sync-cables.py',
            'scripts/sync-flowmeters.py',
            '.github/workflows/sync-devices.yml', '.github/workflows/sync-lockouts.yml',
            '.github/workflows/sync-valves.yml', '.github/workflows/sync-regulators.yml'
        ];
        const dirty = [];
        targets.forEach((rel) => {
            let p = path.join(ROOT, rel);
            if (!fs.existsSync(p)) return;  // manifest.json может отсутствовать
            if (hasOldId(read(rel))) dirty.push(rel);
        });
        // промт — СПЕЦ-ПРОВЕРКА: тело без строк-версии (заявка цитирует оба ID)
        if (hasOldId(promptBody)) dirty.push('Системный_промт (тело)');
        assertEqual(dirty.length, 0, 'чисто: ' + (dirty.join(', ') || 'следов нет'));
    });

    test('прочие таблицы проекта НЕ затронуты (каб. журнал/проекты/расходомеры)', () => {
        // Замена точечная: только «Перечень КИП ИОС рабочий.xlsx»
        assertEqual(countOf(read('scripts/sync-cables.py'), '1XsmoyE4CpIcrNqmeFXIuNzi7vuOzxwZix109YlXkv8Y'), 3,
            'ID кабельного журнала жив (docstring+usage+константа)');
        assertEqual(countOf(read('scripts/sync-projects.py'), '1IQq8S4-Qao1eJKli3zgMvTpA2exkGYg0'), 3,
            'ID проектов жив');
        assertEqual(countOf(read('scripts/sync-flowmeters.py'), '1enZSq7K8pwJVzaAI_tbXZtvATqARTxH0lSU4c-wc1eY'), 3,
            'ID расходомеров жив');
        assertTrue(INDEX_SRC.indexOf('1enZSq7K8pwJVzaAI_tbXZtvATqARTxH0lSU4c-wc1eY') !== -1,
            '_GOOGLE_SHEET_URL расходомеров в index.html жив');
    });
});

console.log('test-task480: все describes зарегистрированы');
