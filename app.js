(function () {
'use strict';
var C;
try { C = window.CONTENT || JSON.parse(window.CONTENT_RAW); } catch (err) { C = null; }
if (!C || !C.lessons) {
    document.addEventListener('DOMContentLoaded', function () {
        var main = document.getElementById('main');
        if (main) main.innerHTML = '<div class="hx-error"><div class="hx-error-title">' + 'المحتوى مش قادر يتحمل' + '</div>' + 'اعمل تحديث للصفحة، ولو المشكلة مستمرة امسح بيانات الموقع من المتصفح.' + '<br><br><button type="button" class="hx-primary" onclick="location.reload()">Reload / إعادة تحميل</button></div>';
    });
    throw err;
}
var store = {
    get: function (key, fallback) { try { var raw = localStorage.getItem('haccp.' + key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; } },
    set: function (key, value) { try { localStorage.setItem('haccp.' + key, JSON.stringify(value)); } catch (e) {} }
};
var state = {
    lang: store.get('lang', 'ar'),
    view: { name: 'home' },
    answers: {}, checked: false,
    progress: store.get('progress', { done: [] }),
    ratings: store.get('skills', {}),
    passed: store.get('project.passed', []),
    openStage: null,
    result: null
};
var UI = {
    ar: { brand: 'الجودة وسلامة الغذاء', tagline: 'من الأساس لمدير جودة', navLabel: 'التنقل', modules: 'الموديولات', forms: 'النماذج', project: 'المشروع', skills: 'المهارات', glossary: 'المصطلحات', sources: 'المراجع', lang: 'English',
        lessons: 'درس', questions: 'سؤال', formsN: 'نموذج', done: 'مكتمل', open: 'ابدأ الدرس', locked: 'مقفول', ready: 'متاح', soon: 'قريبًا',
        progress: 'أتممت', of: 'من', back: 'رجوع', backModules: 'رجوع للموديولات', startQuiz: 'ابدأ الاختبار', retake: 'أعد الاختبار',
        submit: 'صحّح إجاباتي', next: 'الدرس التالي', pass: 'عدّيت. الدرس اللي بعده اتفتح.', fail: 'فيه إجابة غلط. راجع الشرح وحاول تاني.',
        right: 'صح', wrong: 'غلط', why: 'ليه', ref: 'المرجع', factory: 'من أرض المصنع', openForm: 'افتح النموذج', formFor: 'النموذج المرتبط بالدرس',
        columns: 'أعمدة النموذج', example: 'مثال معبأ', notes: 'ملاحظات', copy: 'نزّل Excel (CSV)', print: 'طباعة', reset: 'صفّر التقدم', confirm: 'متأكد؟ اضغط تاني',
        saved: 'تقدمك محفوظ على جهازك.', rate: 'قيّم نفسك 1–5', gaps: 'الفجوات', noGaps: 'مفيش فجوات مسجلة.', gapHint: 'المهارات اللي قيّمتها 3 أو أقل.',
        approved: 'معتمد', addRow: 'إضافة صف', delRow: 'حذف', allGood: 'التسليم مكتمل. المرحلة اللي بعدها اتفتحت.',
        missing: 'التسليم لسه ناقص:', answerAll: 'جاوب على كل الأسئلة الأول.', note: 'تنبيه',
        allXlsx: 'نزّل الـ27 نموذج في ملف Excel واحد', allXlsxHint: 'ملف واحد، 27 ورقة، عربي وإنجليزي، جاهز يتفتح في Excel.' },
    en: { brand: 'Quality & Food Safety', tagline: 'From basics to quality manager', navLabel: 'Navigation', modules: 'Modules', forms: 'Forms', project: 'Project', skills: 'Skills', glossary: 'Glossary', sources: 'Sources', lang: 'العربية',
        lessons: 'lessons', questions: 'questions', formsN: 'forms', done: 'Done', open: 'Open', locked: 'Locked', ready: 'Available', soon: 'Coming',
        progress: 'Completed', of: 'of', back: 'Back', backModules: 'Back to modules', startQuiz: 'Start the quiz', retake: 'Retake',
        submit: 'Check my answers', next: 'Next lesson', pass: 'Passed. The next lesson is open.', fail: 'One answer is wrong. Re-read and try again.',
        right: 'Right', wrong: 'Wrong', why: 'Why', ref: 'Reference', factory: 'From the plant floor', openForm: 'Open the form', formFor: 'Form for this lesson',
        columns: 'Form columns', example: 'Filled example', notes: 'Notes', copy: 'Download Excel (CSV)', print: 'Print', reset: 'Reset progress', confirm: 'Sure? Tap again',
        saved: 'Your progress is saved on this device.', rate: 'Rate yourself 1-5', gaps: 'Gaps', noGaps: 'No gaps recorded.', gapHint: 'Skills you rated 3 or below.',
        approved: 'Approved', addRow: 'Add a row', delRow: 'Remove', allGood: 'Submission complete. The next stage is open.',
        missing: 'Not there yet:', answerAll: 'Answer every question first.', note: 'Note',
        allXlsx: 'Download all 27 forms as one Excel file', allXlsxHint: 'One workbook, 27 sheets, Arabic and English, ready to open in Excel.' }
};
function t(value) { return value ? (value[state.lang] || value.ar || '') : ''; }
function ui() { return UI[state.lang]; }
function esc(text) { return String(text == null ? '' : text).replace(/[&<>"]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]; }); }
function save() { store.set('progress', state.progress); }
function lessonIndex(id) { for (var i = 0; i < C.lessons.length; i++) if (C.lessons[i].id === id) return i; return -1; }
function isDone(id) { return state.progress.done.indexOf(id) >= 0; }
function isUnlocked(index) { return index === 0 || isDone(C.lessons[index - 1].id); }
function go(view) { state.view = view; state.answers = {}; state.checked = false; state.result = null; window.scrollTo(0, 0); render(); }

function blocks(list) {
    return list.map(function (b) {
        if (b.t === 'p') return '<p>' + esc(t(b)) + '</p>';
        if (b.t === 'ul') return '<ul class="bullets">' + b.items.map(function (i) { return '<li>' + esc(t(i)) + '</li>'; }).join('') + '</ul>';
        if (b.t === 'ol') return '<ol>' + b.items.map(function (i) { return '<li>' + esc(t(i)) + '</li>'; }).join('') + '</ol>';
        if (b.t === 'flow') return (b.caption ? '<div class="caption">' + esc(t(b.caption)) + '</div>' : '') + '<ol>' + b.items.map(function (i) { return '<li>' + esc(t(i)) + '</li>'; }).join('') + '</ol>';
        if (b.t === 'note') return '<div class="callout ' + (b.tone || 'note') + '"><h4>' + esc(t(b.title)) + '</h4><p>' + esc(t(b)) + '</p></div>';
        if (b.t === 'fishbone') return renderFishbone(b);
        if (b.t === 'flowchart') return renderFlowchart(b);
        if (b.t === 'table') return '<div class="caption">' + esc(t(b.caption)) + '</div><div class="tablewrap"><table class="plain"><thead><tr>' + b.head.map(function (h) { return '<th>' + esc(t(h)) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function (row) { return '<tr>' + row.map(function (cell) { return '<td>' + esc(t(cell)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        return '';
    }).join('');
}
function renderHome() {
    var u = ui();
    var doneCount = C.lessons.filter(function (l) { return isDone(l.id); }).length;
    var percent = Math.round(doneCount / C.lessons.length * 100);
    var html = '<div class="hx-progress"><div class="hx-progress-line"><span class="hx-progress-fill" style="width:' + percent + '%"></span></div><div class="hx-progress-text">' + u.progress + ' ' + doneCount + ' ' + u.of + ' ' + C.lessons.length + ' ' + u.lessons + '</div></div>';
    html += '<h2>' + esc(t({ ar: 'قبل ما تبدأ', en: 'Before you start' })) + '</h2><ul class="bullets">' + C.howto.map(function (i) { return '<li>' + esc(t(i)) + '</li>'; }).join('') + '</ul>';
    html += '<h2>' + u.modules + '</h2><div class="hx-list">';
    C.modules.forEach(function (m, i) {
        var list = C.lessons.filter(function (l) { return l.module === m.id; });
        var done = list.filter(function (l) { return isDone(l.id); }).length;
        var ready = m.status === 'ready';
        html += '<button type="button" class="hx-card' + (ready ? '' : ' is-soon') + '" data-go="module:' + m.id + '">' +
            '<span class="hx-card-num">' + (i + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(m.title)) + '</span>' +
            '<span class="hx-card-meta">' + (ready ? list.length + ' ' + u.lessons + ' · ' + u.progress + ' ' + done : esc(t(m.summary).slice(0, 120))) + '</span></span>' +
            '<span class="hx-status' + (ready ? ' is-done' : '') + '">' + (ready ? u.ready : u.soon) + '</span></button>';
    });
    html += '</div><div class="hx-reset"><button type="button" class="hx-quiet" data-action="reset">' + u.reset + '</button></div>';
    return html;
}
function renderModule(id) {
    var u = ui();
    var m = C.modules.filter(function (x) { return x.id === id; })[0];
    var html = '<button type="button" class="hx-quiet hx-back" data-go="home">' + u.backModules + '</button>';
    html += '<h2>' + esc(t(m.title)) + '</h2><p class="goal">' + esc(t(m.summary)) + '</p>';
    if (m.notice) html += '<div class="callout warning"><h4>' + u.note + '</h4><p>' + esc(t(m.notice)) + '</p></div>';
    if (m.status !== 'ready') return html + '<p class="caption">' + esc(t({ ar: 'الموديول ده مش في النسخة الحالية.', en: 'This module is not in the current version.' })) + '</p>';
    C.tracks.filter(function (tr) { return tr.module === id; }).forEach(function (track) {
        html += '<h2>' + esc(t(track.title)) + '</h2><div class="hx-list">';
        track.lessonIds.forEach(function (lid) {
            var lesson = C.lessons[lessonIndex(lid)];
            var open = isUnlocked(lessonIndex(lid));
            var finished = isDone(lid);
            html += '<button type="button" class="hx-card' + (open ? '' : ' is-locked') + '"' + (open ? ' data-go="lesson:' + lid + '"' : ' disabled') + '>' +
                '<span class="hx-card-num">' + lesson.num + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(lesson.title)) + '</span>' +
                '<span class="hx-card-meta">' + lesson.quiz.length + ' ' + u.questions + '</span></span>' +
                '<span class="hx-status' + (finished ? ' is-done' : open ? '' : ' is-locked') + '">' + (finished ? u.done : open ? u.open : u.locked) + '</span></button>';
        });
        html += '</div>';
    });
    return html;
}
function renderLesson(id) {
    var u = ui();
    var lesson = C.lessons[lessonIndex(id)];
    var form = C.forms.filter(function (f) { return f.id === lesson.formId; })[0];
    var html = '<button type="button" class="hx-quiet hx-back" data-go="module:' + lesson.module + '">' + u.backModules + '</button>';
    html += '<h2>' + esc(t(lesson.title)) + '</h2><p class="goal">' + esc(t(lesson.goal)) + '</p>';
    html += '<div class="hx-refs">' + lesson.refs.map(function (r) { return '<span class="hx-ref">' + esc(r) + '</span>'; }).join('') + '</div>';
    html += blocks(lesson.blocks);
    if (EXTRA[id]) html += blocks(EXTRA[id]);
    html += '<div class="callout note"><h4>' + u.factory + '</h4><p>' + esc(t(lesson.factory)) + '</p></div>';
    if (form) html += '<div class="hx-formlink"><div class="hx-formlink-text">' + u.formFor + '</div><button type="button" class="hx-primary" data-go="form:' + form.id + '">' + u.openForm + ': ' + esc(t(form.title)) + '</button></div>';
    html += '<div class="hx-cta"><button type="button" class="hx-primary" data-go="quiz:' + id + '">' + (isDone(id) ? u.retake : u.startQuiz) + '</button></div>';
    return html;
}
function renderQuiz(id) {
    var u = ui();
    var lesson = C.lessons[lessonIndex(id)];
    var answered = lesson.quiz.every(function (_, i) { return state.answers[i] !== undefined; });
    var allRight = lesson.quiz.every(function (q, i) { return state.answers[i] === q.a; });
    var html = '<button type="button" class="hx-quiet hx-back" data-go="lesson:' + id + '">' + u.back + '</button>';
    html += '<h2>' + (state.lang === 'ar' ? 'اختبار: ' : 'Quiz: ') + esc(t(lesson.title)) + '</h2><div class="hx-quiz">';
    lesson.quiz.forEach(function (q, qi) {
        var picked = state.answers[qi];
        html += '<div class="hx-q"><div class="hx-q-text">' + (qi + 1) + '. ' + esc(t(q.q)) + '</div><div class="hx-opts">';
        q.opts.forEach(function (opt, oi) {
            var cls = '';
            if (!state.checked) cls = picked === oi ? ' is-picked' : '';
            else cls = oi === q.a ? ' is-right' : (picked === oi ? ' is-wrong' : '');
            html += '<button type="button" class="hx-opt' + cls + '" data-pick="' + qi + ':' + oi + '"' + (state.checked ? ' disabled' : '') + '><span class="hx-opt-mark"></span><span>' + esc(t(opt)) + '</span></button>';
        });
        html += '</div>';
        if (state.checked) html += '<div class="hx-feedback ' + (picked === q.a ? 'is-right' : 'is-wrong') + '"><div class="hx-feedback-head">' + (picked === q.a ? u.right : u.wrong) + '</div><div>' + u.why + ': ' + esc(t(q.why)) + '</div><div class="hx-feedback-ref">' + u.ref + ': ' + esc(q.ref) + '</div></div>';
        html += '</div>';
    });
    html += '</div>';
    if (!state.checked) {
        html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="check"' + (answered ? '' : ' disabled') + '>' + u.submit + '</button>' + (answered ? '' : '<span class="hx-hint">' + u.answerAll + '</span>') + '</div>';
    } else {
        html += '<div class="hx-cta"><div class="hx-result ' + (allRight ? 'is-right' : 'is-wrong') + '">' + (allRight ? u.pass : u.fail) + '</div>';
        if (allRight && lessonIndex(id) + 1 < C.lessons.length) html += '<button type="button" class="hx-primary" data-go="lesson:' + C.lessons[lessonIndex(id) + 1].id + '">' + u.next + '</button>';
        if (!allRight) html += '<button type="button" class="hx-quiet" data-action="retry">' + u.retake + '</button>';
        html += '</div>';
    }
    return html;
}
function formCsv(form) {
    var rows = [form.columns.map(function (c) { return t(c); })];
    if (form.example) rows.push(form.example.map(function (c) { return t(c); }));
    var blank = form.columns.map(function () { return ''; });
    for (var i = 0; i < (form.rows || 5); i++) rows.push(blank);
    return '\ufeff' + rows.map(function (row) { return row.map(function (cell) { return '"' + String(cell || '').replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
}
function renderForm(id) {
    var u = ui();
    var form = C.forms.filter(function (f) { return f.id === id; })[0];
    var html = '<button type="button" class="hx-quiet hx-back" data-go="forms">' + u.back + '</button>';
    html += '<h2>' + esc(t(form.title)) + '</h2><p>' + esc(t(form.purpose)) + '</p><div class="caption">' + u.ref + ': ' + esc(form.ref) + '</div>';
    html += '<div class="hx-formcols"><div class="hx-formcol-head">' + u.columns + '</div>';
    form.columns.forEach(function (c, i) {
        html += '<div class="hx-formcol"><div class="hx-formcol-name">' + (i + 1) + '. ' + esc(t(c)) + '</div>' + (form.example && form.example[i] ? '<div class="hx-formcol-value">' + u.example + ': ' + esc(t(form.example[i])) + '</div>' : '') + '</div>';
    });
    html += '</div>';
    if (form.note) html += '<div class="callout note"><h4>' + u.notes + '</h4><p>' + esc(t(form.note)) + '</p></div>';
    html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="csv:' + id + '">' + u.copy + '</button><button type="button" class="hx-quiet" data-action="print">' + u.print + '</button></div>';
    return html;
}
function renderForms() {
    var u = ui();
    var html = '<h2>' + u.forms + '</h2>';
    html += '<div class="hx-formlink"><div class="hx-formlink-text">' + u.allXlsxHint + '</div><button type="button" class="hx-primary" data-action="allxlsx">' + u.allXlsx + '</button></div>';
    html += '<div class="hx-list">';
    C.forms.forEach(function (f, i) {
        html += '<button type="button" class="hx-card" data-go="form:' + f.id + '"><span class="hx-card-num">' + (i + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(f.title)) + '</span><span class="hx-card-meta">' + esc(f.ref) + '</span></span><span class="hx-status">' + u.openForm + '</span></button>';
    });
    return html + '</div>';
}
function renderGlossary() {
    var u = ui();
    return '<h2>' + u.glossary + '</h2><div class="hx-terms">' + C.glossary.map(function (g) {
        return '<div class="hx-term"><div class="hx-term-name">' + esc(t(g.term)) + '</div><div class="hx-term-def">' + esc(t(g.def)) + '</div><div class="hx-term-src">' + esc(g.src) + '</div></div>';
    }).join('') + '</div>';
}
function renderSources() {
    var u = ui();
    return '<h2>' + u.sources + '</h2><div class="hx-terms">' + C.sources.map(function (s) {
        return '<div class="hx-term"><div class="hx-term-name">' + esc(s.label) + '</div><div class="hx-term-def">' + esc(t(s.title)) + '</div><div class="hx-term-src">' + esc(t(s.citation)) + '</div>' + (s.url ? '<a class="hx-srclink" href="' + esc(s.url) + '" target="_blank" rel="noreferrer">' + esc(s.url) + '</a>' : '') + '</div>';
    }).join('') + '</div>';
}
function renderSkills() {
    var u = ui();
    var html = '<h2>' + u.skills + '</h2><p class="caption">' + u.rate + '</p>';
    C.skillLayers.forEach(function (layer) {
        html += '<div class="hx-skilllayer"><div class="hx-skilllayer-title">' + esc(t(layer.title)) + '</div>';
        C.skills.filter(function (s) { return s.layer === layer.id; }).forEach(function (s) {
            html += '<div class="hx-skill"><div class="hx-field-label">' + esc(t(s.name)) + '</div><div class="hx-opts" style="flex-direction:row;flex-wrap:wrap">';
            [1, 2, 3, 4, 5].forEach(function (n) {
                html += '<button type="button" class="hx-opt' + (state.ratings[s.id] == n ? ' is-picked' : '') + '" style="width:auto;min-width:48px;justify-content:center" data-rate="' + s.id + ':' + n + '">' + n + '</button>';
            });
            html += '</div></div>';
        });
        html += '</div>';
    });
    var gaps = C.skills.filter(function (s) { return state.ratings[s.id] && Number(state.ratings[s.id]) <= 3; });
    html += '<h2>' + u.gaps + '</h2><p class="caption">' + u.gapHint + '</p>';
    if (!gaps.length) html += '<div class="hx-empty">' + u.noGaps + '</div>';
    else html += '<div class="hx-list">' + gaps.map(function (s) {
        return '<div class="hx-gap"><div class="hx-gap-name">' + esc(t(s.name)) + ' <span class="hx-gap-score">' + state.ratings[s.id] + '/5</span></div><div class="hx-gap-links">' +
            s.lessons.map(function (lid) { var l = C.lessons[lessonIndex(lid)]; return '<button type="button" class="hx-quiet hx-gaplink" data-go="lesson:' + lid + '">' + l.num + '. ' + esc(t(l.title)) + '</button>'; }).join('') + '</div></div>';
    }).join('') + '</div>';
    return html;
}
function seedStage(stage) {
    var data = {};
    stage.tables.forEach(function (table) {
        var blank = {};
        table.columns.forEach(function (c) { blank[c.key] = ''; });
        data[table.id] = [];
        for (var i = 0; i < (table.seed || 2); i++) data[table.id].push(Object.assign({}, blank));
    });
    return data;
}
function stageData(id) { return store.get('project.' + id, null) || seedStage(C.project.stages.filter(function (s) { return s.id === id; })[0]); }
function allStageData() { var all = {}; C.project.stages.forEach(function (s) { all[s.id] = stageData(s.id); }); return all; }
function rowsOf(all, ref) { var parts = ref.split('.'); return (all[parts[0]] || {})[parts[1]] || []; }
function evaluate(stage, all) {
    return stage.criteria.map(function (c) {
        var rows = (all[stage.id] || {})[c.table] || [];
        var ok = true;
        var lower = function (v) { return String(v || '').trim().toLowerCase(); };
        if (c.type === 'filled') ok = rows.length > 0 && rows.every(function (r) { return Object.keys(r).every(function (k) { return String(r[k] || '').trim().length > 0; }); });
        if (c.type === 'minRows') ok = rows.length >= c.min;
        if (c.type === 'minLength') ok = rows.length > 0 && rows.every(function (r) { return String(r[c.col] || '').trim().length >= c.min; });
        if (c.type === 'uniqueCol') { var vals = rows.map(function (r) { return lower(r[c.col]); }).filter(Boolean); ok = vals.length === new Set(vals).size && vals.length === rows.length; }
        if (c.type === 'oneOf') { var allowed = c.values.map(lower); ok = rows.length > 0 && rows.every(function (r) { return allowed.indexOf(lower(r[c.col])) >= 0; }); }
        if (c.type === 'ifThen') ok = rows.every(function (r) { return c.when.map(lower).indexOf(lower(r[c.col])) < 0 || String(r[c.thenCol] || '').trim().length > 0; });
        if (c.type === 'keywords') { var hay = rows.map(function (r) { return lower(r[c.col]); }).join(' | '); ok = c.any.some(function (w) { return hay.indexOf(w.toLowerCase()) >= 0; }); }
        if (c.type === 'covers') {
            var src = rowsOf(all, c.fromTable);
            if (c.filter) { var allow = c.filter.when.map(lower); src = src.filter(function (r) { return allow.indexOf(lower(r[c.filter.col])) >= 0; }); }
            var wanted = src.map(function (r) { return lower(r[c.fromCol]); }).filter(Boolean);
            var have = rows.map(function (r) { return lower(r[c.col]); });
            ok = wanted.length > 0 && wanted.every(function (v) { return have.indexOf(v) >= 0; });
        }
        return { id: c.id, ok: ok, text: t(c.text) };
    });
}
function renderProject() {
    var u = ui();
    var html = '<h2>' + esc(t(C.project.title)) + '</h2><p>' + esc(t(C.project.intro)) + '</p><p class="caption">' + esc(t(C.project.notice)) + '</p>';
    html += blocks([PROJECT_FLOW]);
    html += '<div class="hx-list">';
    C.project.stages.forEach(function (stage, i) {
        var open = i === 0 || state.passed.indexOf(C.project.stages[i - 1].id) >= 0;
        var done = state.passed.indexOf(stage.id) >= 0;
        html += '<button type="button" class="hx-card' + (open ? '' : ' is-locked') + '"' + (open ? ' data-stage="' + stage.id + '"' : ' disabled') + '><span class="hx-card-num">' + (i + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(stage.title)) + '</span><span class="hx-card-meta">' + stage.criteria.length + ' ' + (state.lang === 'ar' ? 'معيار تقييم' : 'criteria') + '</span></span><span class="hx-status' + (done ? ' is-done' : open ? '' : ' is-locked') + '">' + (done ? u.approved : open ? u.open : u.locked) + '</span></button>';
    });
    html += '</div>';
    var stage = C.project.stages.filter(function (s) { return s.id === state.openStage; })[0];
    if (stage) {
        var data = stageData(stage.id);
        html += '<h2>' + esc(t(stage.title)) + '</h2><p class="goal">' + esc(t(stage.brief)) + '</p>';
        stage.tables.forEach(function (table) {
            html += '<div class="hx-table-edit"><div class="hx-skilllayer-title">' + esc(t(table.label)) + '</div>';
            (data[table.id] || []).forEach(function (row, ri) {
                html += '<div class="hx-rowcard"><div class="hx-rowcard-head"><span>' + (ri + 1) + '</span><button type="button" class="hx-quiet hx-rowdel" data-delrow="' + stage.id + ':' + table.id + ':' + ri + '">' + u.delRow + '</button></div>';
                table.columns.forEach(function (col) {
                    html += '<label class="hx-field"><span class="hx-field-label">' + esc(t(col.label)) + '</span><input class="hx-input" data-cell="' + stage.id + ':' + table.id + ':' + ri + ':' + col.key + '" value="' + esc(row[col.key]) + '"></label>';
                });
                html += '</div>';
            });
            html += '<button type="button" class="hx-quiet" data-addrow="' + stage.id + ':' + table.id + '">+ ' + u.addRow + '</button></div>';
        });
        html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="review">' + (state.lang === 'ar' ? 'راجع التسليم' : 'Review the submission') + '</button></div>';
        if (state.result) {
            var allOk = state.result.every(function (c) { return c.ok; });
            html += '<div class="hx-review"><div class="hx-result ' + (allOk ? 'is-right' : 'is-wrong') + '">' + (allOk ? u.allGood : u.missing) + '</div><ul class="hx-checks">' + state.result.map(function (c) {
                return '<li class="' + (c.ok ? 'is-ok' : 'is-bad') + '"><span class="hx-checkmark">' + (c.ok ? '✓' : '✕') + '</span><span>' + esc(c.text) + '</span></li>';
            }).join('') + '</ul></div>';
        }
    }
    return html;
}
function render() {
    var u = ui();
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    var brandEl = document.querySelector('.app-brand'), tagEl = document.querySelector('.app-tagline'), navEl = document.getElementById('nav');
    if (brandEl) brandEl.textContent = u.brand;
    if (tagEl) tagEl.textContent = u.tagline;
    if (navEl) navEl.setAttribute('aria-label', u.navLabel);
    document.title = u.brand + ' — ' + u.tagline;
    document.getElementById('app-sub').textContent = C.lessons.length + ' ' + u.lessons + ' · ' + C.lessons.reduce(function (n, l) { return n + l.quiz.length; }, 0) + ' ' + u.questions + ' · ' + C.forms.length + ' ' + u.formsN;
    var nav = [['home', u.modules], ['forms', u.forms], ['project', u.project], ['skills', u.skills], ['glossary', u.glossary], ['sources', u.sources]];
    var v = state.view;
    var active = (v.name === 'home' || v.name === 'module' || v.name === 'lesson' || v.name === 'quiz') ? 'home' : (v.name === 'form' ? 'forms' : v.name);
    document.getElementById('nav').innerHTML = nav.map(function (item) {
        return '<button type="button" class="hx-navlink' + (active === item[0] ? ' is-active' : '') + '" data-go="' + item[0] + '">' + item[1] + '</button>';
    }).join('') + '<button type="button" class="hx-lang" data-action="lang">' + u.lang + '</button>';
    var body = '';
    if (v.name === 'home') body = renderHome();
    if (v.name === 'module') body = renderModule(v.id);
    if (v.name === 'lesson') body = renderLesson(v.id);
    if (v.name === 'quiz') body = renderQuiz(v.id);
    if (v.name === 'forms') body = renderForms();
    if (v.name === 'form') body = renderForm(v.id);
    if (v.name === 'glossary') body = renderGlossary();
    if (v.name === 'sources') body = renderSources();
    if (v.name === 'skills') body = renderSkills();
    if (v.name === 'project') body = renderProject();
    document.getElementById('main').innerHTML = body;
    document.getElementById('foot').textContent = (state.lang === 'ar' ? 'النسخة 1.0، محدثة 13 ديسمبر 2026. المحتوى مبني على CXC 1-1969 تنقيح 2022 و ISO 22000:2018 و ISO 9001:2026 وقرارات هيئة سلامة الغذاء. ' : 'Version 1.0, updated 13 December 2026. Content follows CXC 1-1969 (2022), ISO 22000:2018, ISO 9001:2026 and NFSA decrees. ') + u.saved;
}
document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-go],[data-action],[data-pick],[data-rate],[data-stage],[data-addrow],[data-delrow]');
    if (!el) return;
    var goAttr = el.getAttribute('data-go');
    if (goAttr) {
        if (goAttr === 'home' || goAttr === 'forms' || goAttr === 'glossary' || goAttr === 'sources' || goAttr === 'skills' || goAttr === 'project') return go({ name: goAttr });
        var parts = goAttr.split(':');
        if (parts[0] === 'module') return go({ name: 'module', id: parts[1] });
        if (parts[0] === 'lesson') return go({ name: 'lesson', id: parts[1] });
        if (parts[0] === 'quiz') return go({ name: 'quiz', id: parts[1] });
        if (parts[0] === 'form') return go({ name: 'form', id: parts[1] });
    }
    var pick = el.getAttribute('data-pick');
    if (pick) { var p = pick.split(':'); state.answers[Number(p[0])] = Number(p[1]); return render(); }
    var rate = el.getAttribute('data-rate');
    if (rate) { var r = rate.split(':'); state.ratings[r[0]] = Number(r[1]); store.set('skills', state.ratings); return render(); }
    var stageId = el.getAttribute('data-stage');
    if (stageId) { state.openStage = stageId === state.openStage ? null : stageId; state.result = null; return render(); }
    var add = el.getAttribute('data-addrow');
    if (add) {
        var ap = add.split(':');
        var data = stageData(ap[0]);
        var table = C.project.stages.filter(function (s) { return s.id === ap[0]; })[0].tables.filter(function (x) { return x.id === ap[1]; })[0];
        var blank = {}; table.columns.forEach(function (c) { blank[c.key] = ''; });
        data[ap[1]].push(blank); store.set('project.' + ap[0], data); return render();
    }
    var del = el.getAttribute('data-delrow');
    if (del) {
        var dp = del.split(':');
        var d2 = stageData(dp[0]);
        d2[dp[1]].splice(Number(dp[2]), 1); store.set('project.' + dp[0], d2); return render();
    }
    var action = el.getAttribute('data-action');
    if (!action) return;
    if (action === 'lang') { state.lang = state.lang === 'ar' ? 'en' : 'ar'; store.set('lang', state.lang); return render(); }
    if (action === 'reset') {
        if (el.dataset.confirm) { state.progress = { done: [] }; state.passed = []; save(); store.set('project.passed', []); delete el.dataset.confirm; render(); }
        else { el.dataset.confirm = '1'; el.textContent = ui().confirm; }
        return;
    }
    if (action === 'check') {
        var lesson = C.lessons[lessonIndex(state.view.id)];
        state.checked = true;
        if (lesson.quiz.every(function (q, i) { return state.answers[i] === q.a; }) && !isDone(lesson.id)) { state.progress.done.push(lesson.id); save(); }
        return render();
    }
    if (action === 'retry') { state.answers = {}; state.checked = false; return render(); }
    if (action.indexOf('csv:') === 0) {
        var form = C.forms.filter(function (f) { return f.id === action.slice(4); })[0];
        var blob = new Blob([formCsv(form)], { type: 'text/csv;charset=utf-8' });
        var link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'form-' + form.id + '.csv';
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        return;
    }
    if (action === 'allxlsx') {
        var raw = atob(window.FORMS_XLSX_B64 || ''), bytes = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        var url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = 'HACCP-PRP-forms.xlsx'; document.body.appendChild(a); a.click();
        document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        return;
    }
    if (action === 'print') return window.print();
    if (action === 'review') {
        var s = C.project.stages.filter(function (x) { return x.id === state.openStage; })[0];
        state.result = evaluate(s, allStageData());
        if (state.result.every(function (c) { return c.ok; }) && state.passed.indexOf(s.id) < 0) { state.passed.push(s.id); store.set('project.passed', state.passed); }
        return render();
    }
});
document.addEventListener('input', function (event) {
    var cell = event.target.getAttribute && event.target.getAttribute('data-cell');
    if (!cell) return;
    var parts = cell.split(':');
    var data = stageData(parts[0]);
    data[parts[1]][Number(parts[2])][parts[3]] = event.target.value;
    store.set('project.' + parts[0], data);
});
render();

/* ============================================================
   Diagrams: fishbone (Ishikawa) + process flowchart
   Pure SVG / CSS, no external libraries, works offline.
   ============================================================ */
function svgEsc(text) { return String(text == null ? '' : text).replace(/[&<>]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]; }); }
function pair(ar, en) { return { ar: ar, en: en }; }

var FISH = {
    title: pair('رسم عظمة السمكة: شكوى تكتل في الموتزاريلا', 'Fishbone diagram: lumps complaint in mozzarella'),
    effect: pair('شكوى العميل: تكتلات في الموتزاريلا', 'Customer complaint: lumps in the mozzarella'),
    hint: pair('الرسم أوسع من الشاشة، اسحبه أفقيًا. الأسباب كاملة مكتوبة تحته.', 'The diagram is wider than the screen, drag it sideways. Full causes are written below.'),
    rootTitle: pair('السبب الجذري المحدد', 'The root cause selected'),
    root: pair('وقت التخثير ونسبة البادئ مش مضبوطين، ومعاهم مقياس pH غير معاير، فالشبكة البروتينية ما بتتماسكش كفاية قبل الشد، والتكتلات بتظهر بعد التبريد.',
        'Curd time and starter dose are not controlled, and the pH meter is not calibrated, so the protein network does not set properly before stretching and lumps appear after cooling.'),
    why: pair('ليه السبب ده مش غيره: سجلات الدفعات اللي فيها الشكوى بتورّي تفاوت في زمن التخثير بين الورديات، وسجل المعايرة بيقول إن مقياس pH متأخر شهرين، وشكاوى التكتل بتتركز في الدفعات اللي اتشدّت بدري. باقي الفروع مالهاش علاقة مباشرة بالشكوى.',
        'Why this one and not the others: batch records from the affected lots show curd time varying between shifts, the calibration log shows the pH meter overdue by two months, and lump complaints cluster in the lots stretched early. The other branches do not track with the complaint.'),
    branches: [
        { name: pair('عمالة', 'People'), causes: [
            pair('مشغل جديد على خط الشد بدون تدريب موثق', 'New operator on the stretching line with no documented training'),
            pair('تبديل وردية بدون تسليم بيانات الدفعة', 'Shift change without handing over the batch data'),
            pair('مفيش مسؤولية واضحة عن قياس pH', 'No clear owner for the pH check')] },
        { name: pair('معدات', 'Equipment'), causes: [
            pair('مقياس pH متأخر في المعايرة شهرين', 'pH meter two months overdue for calibration'),
            pair('مقلب/سكينة التقطيع بسرعة غير مناسبة', 'Cutter or agitator running at the wrong speed'),
            pair('حرارة ماء الشد غير مستقرة', 'Stretching water temperature not stable')] },
        { name: pair('مواد خام', 'Materials'), causes: [
            pair('بادئ نشاطه ضعيف أو ملوث بعاثيات', 'Starter culture weak or phage-contaminated'),
            pair('منفحة قرب انتهاء صلاحيتها', 'Rennet close to expiry'),
            pair('لبن خام بحموضة عالية عند الاستلام', 'Raw milk received with high acidity')] },
        { name: pair('طريقة', 'Method'), causes: [
            pair('نسبة بادئ/منفحة بالمعلقة مش بالوزن', 'Starter and rennet dosed by scoop, not weighed'),
            pair('زمن التخثير مش ثابت لكل دفعة', 'Curd time not fixed per batch'),
            pair('مفيش نقطة قياس pH قبل الشد', 'No pH check point before stretching')] },
        { name: pair('بيئة وقياس', 'Environment and measurement'), causes: [
            pair('حرارة غرفة التعبئة غير مضبوطة', 'Filling room temperature not controlled'),
            pair('تداول عنيف للقوالب أثناء التبريد', 'Rough handling of moulds during cooling'),
            pair('مفيش سجل لقراءة pH الدفعة', 'No record of the batch pH reading')] }
    ]
};

function renderFishbone(b) {
    var d = b.data || FISH;
    var RTL = state.lang === 'ar';
    var W = 1000, H = 560, spineY = H / 2;
    var headW = 190, x0 = 40, x1 = W - headW - 30;
    var px = RTL ? function (x) { return W - x; } : function (x) { return x; };
    var anchor = RTL ? 'end' : 'start';
    var g = [];
    g.push('<line x1="' + px(x0) + '" y1="' + spineY + '" x2="' + px(x1) + '" y2="' + spineY + '" stroke="var(--c-brand)" stroke-width="3"/>');
    var hx = RTL ? 12 : W - headW - 12;
    g.push('<rect x="' + hx + '" y="' + (spineY - 46) + '" width="' + headW + '" height="92" rx="12" fill="var(--c-brand-weak)" stroke="var(--c-brand)" stroke-width="2"/>');
    var eff = (d.effect && d.effect[state.lang]) || '';
    var words = eff.split(' ');
    var mid = Math.ceil(words.length / 2);
    g.push('<text x="' + (hx + headW / 2) + '" y="' + (spineY - 8) + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--c-brand)">' + svgEsc(words.slice(0, mid).join(' ')) + '</text>');
    g.push('<text x="' + (hx + headW / 2) + '" y="' + (spineY + 16) + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--c-brand)">' + svgEsc(words.slice(mid).join(' ')) + '</text>');
    var up = [0.17, 0.42, 0.67], down = [0.30, 0.55];
    var bones = [];
    up.forEach(function (f, i) { bones.push({ branch: d.branches[i], base: x0 + (x1 - x0) * f, dir: -1 }); });
    down.forEach(function (f, i) { bones.push({ branch: d.branches[i + 3], base: x0 + (x1 - x0) * f, dir: 1 }); });
    bones.forEach(function (bone) {
        var len = 200, bx = bone.base, by = spineY;
        var tipX = bx - len * 0.72, tipY = by + bone.dir * len;
        g.push('<line x1="' + px(bx) + '" y1="' + by + '" x2="' + px(tipX) + '" y2="' + tipY + '" stroke="var(--c-line-strong)" stroke-width="2.5"/>');
        var nameY = bone.dir < 0 ? tipY - 12 : tipY + 22;
        g.push('<text x="' + px(tipX) + '" y="' + nameY + '" text-anchor="middle" font-size="14" font-weight="700" fill="var(--c-text)">' + svgEsc(bone.branch.name[state.lang]) + '</text>');
        var n = bone.branch.causes.length;
        bone.branch.causes.forEach(function (cause, k) {
            var f = 0.30 + (k * (0.62 / Math.max(1, n - 1)));
            var cxp = bx - len * 0.72 * f, cyp = by + bone.dir * len * f;
            var textX = cxp + (RTL ? -10 : 10);
            g.push('<line x1="' + px(cxp) + '" y1="' + cyp + '" x2="' + px(cxp + (RTL ? 14 : -14)) + '" y2="' + cyp + '" stroke="var(--c-line)" stroke-width="2"/>');
            var short = cause[state.lang].split(' ').slice(0, 5).join(' ');
            g.push('<text x="' + px(textX) + '" y="' + (cyp + 4) + '" text-anchor="' + anchor + '" font-size="11.5" fill="var(--c-text-2)">' + svgEsc((k + 1) + '. ' + short) + '</text>');
        });
    });
    var list = d.branches.map(function (br, i) {
        return '<div class="hx-branch"><div class="hx-branch-head">' + svgEsc(br.name[state.lang]) + '</div><ul>' + br.causes.map(function (c) {
            return '<li>' + svgEsc(c[state.lang]) + '</li>';
        }).join('') + '</ul></div>';
    }).join('');
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        '<div class="hx-fishwrap"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + svgEsc(d.title[state.lang]) + '">' + g.join('') + '</svg></div>' +
        '<div class="hx-scrollhint">' + svgEsc(d.hint[state.lang]) + '</div>' +
        '<div class="hx-branchlist">' + list + '</div>' +
        '<div class="hx-root"><div class="hx-root-head">' + svgEsc(d.rootTitle[state.lang]) + '</div><p>' + svgEsc(d.root[state.lang]) + '</p><p class="hx-root-why">' + svgEsc(d.why[state.lang]) + '</p></div>' +
        '</div>';
}

var FLOW = {
    title: pair('خريطة تدفق خط الموتزاريلا', 'Mozzarella line process flow diagram'),
    hint: pair('كل خطوة مكتوب نوع عمليتها، ونقاط التحكم الحرجة معلّمة، والحدود الحرجة تحت الرسم.', 'Each step shows its operation type, the critical control points are marked, and the critical limits are listed below the diagram.'),
    ccpLegend: pair('CCP', 'CCP'),
    limitsTitle: pair('الحدود الحرجة لنقاط التحكم', 'Critical limits for the control points'),
    limitsNote: pair('الأرقام دي أمثلة شائعة على حدود حرجة. المصنع بيعتمد حدوده من المواصفة والجهة الرقابية وبعد التحقق، مش من هنا.', 'These figures are common examples of critical limits. A plant adopts its own limits from the standard, the regulator and its validation, not from this page.'),
    steps: [
        { name: pair('استلام اللبن الخام', 'Receiving raw milk'), op: pair('استلام وفحص', 'Receiving and inspection'), ccp: null },
        { name: pair('تبريد وتخزين اللبن', 'Cooling and milk storage'), op: pair('تخزين مبرد', 'Cold storage'), ccp: null },
        { name: pair('البسترة', 'Pasteurisation'), op: pair('معالجة حرارية', 'Heat treatment'), ccp: 'CCP-1' },
        { name: pair('إضافة المنفحة والبادئ', 'Adding rennet and starter'), op: pair('تجبين', 'Coagulation'), ccp: null },
        { name: pair('التقطيع والتحريك', 'Cutting and stirring the curd'), op: pair('فصل الشرش', 'Whey separation'), ccp: null },
        { name: pair('الشد والتشكيل', 'Stretching and moulding'), op: pair('تشكيل حراري', 'Hot forming'), ccp: null },
        { name: pair('التمليح', 'Salting'), op: pair('تمليح', 'Salting'), ccp: null },
        { name: pair('التعبئة وكشف المعادن', 'Filling and metal detection'), op: pair('تعبئة وفحص', 'Packing and inspection'), ccp: 'CCP-2' },
        { name: pair('التبريد والتخزين والتوزيع', 'Cooling, storage and distribution'), op: pair('تخزين مبرد وتوزيع', 'Cold storage and distribution'), ccp: null }
    ],
    limits: [
        { id: 'CCP-1', what: pair('البسترة: 72°م لمدة 15 ثانية (مثال شائع، يتأكد بالتحقق)', 'Pasteurisation: 72°C for 15 s (common example, confirm by validation)'),
            mon: pair('مقياس حرارة مسجل على المخرج + صمام رجوع', 'Recording thermometer on the outlet plus a flow diversion valve') },
        { id: 'CCP-2', what: pair('كشف المعادن: حسب مواصفة الجهاز (مثال: حديد 1.5 مم، غير حديدي 2.0 مم، ستانلس 2.5 مم)', 'Metal detection: per the detector specification (example: Fe 1.5 mm, non-Fe 2.0 mm, stainless 2.5 mm)'),
            mon: pair('اختبار الجهاز في بداية ونهاية الوردية بقطع اختبار', 'Challenge the detector with test pieces at the start and end of each shift') }
    ]
};

function renderFlowchart(b) {
    var d = b.data || FLOW;
    var steps = d.steps.map(function (s, i) {
        var ccp = s.ccp ? '<span class="hx-ccp">' + svgEsc(s.ccp) + '</span>' : '';
        return (i ? '<div class="hx-flowarrow" aria-hidden="true">↓</div>' : '') +
            '<div class="hx-flowstep' + (s.ccp ? ' is-ccp' : '') + '"><span class="hx-flow-num">' + (i + 1) + '</span>' +
            '<span class="hx-flow-body"><span class="hx-flow-name">' + svgEsc(s.name[state.lang]) + '</span>' +
            '<span class="hx-flow-op">' + svgEsc(s.op[state.lang]) + '</span></span>' + ccp + '</div>';
    }).join('');
    var limits = d.limits.map(function (l) {
        return '<div class="hx-limit"><div class="hx-limit-head"><span class="hx-ccp">' + svgEsc(l.id) + '</span> ' + svgEsc(l.what[state.lang]) + '</div>' +
            '<div class="hx-limit-mon">' + svgEsc(l.mon[state.lang]) + '</div></div>';
    }).join('');
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        '<div class="hx-flow">' + steps + '</div>' +
        '<div class="hx-scrollhint">' + svgEsc(d.hint[state.lang]) + '</div>' +
        '<div class="hx-limits"><div class="hx-diagram-sub">' + svgEsc(d.limitsTitle[state.lang]) + '</div>' + limits +
        '<div class="hx-scrollhint">' + svgEsc(d.limitsNote[state.lang]) + '</div></div></div>';
}

var EXTRA = {
    c2: [{ t: 'fishbone', data: FISH }],
    ci2: [{ t: 'fishbone', data: FISH }],
    s4: [{ t: 'flowchart', data: FLOW }],
    s5: [{ t: 'flowchart', data: FLOW }]
};
var PROJECT_FLOW = { t: 'flowchart', data: FLOW };

})();
