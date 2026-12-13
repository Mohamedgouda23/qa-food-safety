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
        if (b.t === 'fivewhy') return renderFiveWhy(b);
        if (b.t === 'checklist') return renderChecklist(b);
        if (b.t === 'histogram') return renderHistogram(b);
        if (b.t === 'pareto') return renderPareto(b);
        if (b.t === 'scatter') return renderScatter(b);
        if (b.t === 'control') return renderControl(b);
        if (b.t === 'riskmatrix') return renderRiskMatrix(b);
        if (b.t === 'fmea') return renderFmea(b);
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
    if (typeof EXTRA !== 'undefined' && EXTRA[id]) html += blocks(EXTRA[id]);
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
    var openCount = PLAN.sections.filter(function (sec) { return state.passed.indexOf(sec.stage) >= 0; }).length;
    html += '<button type="button" class="hx-card hx-plancard" data-go="plan"><span class="hx-card-num">' + openCount + '/' + PLAN.sections.length + '</span><span class="hx-card-body"><span class="hx-card-title">' + svgEsc(PLAN.title[state.lang]) + '</span><span class="hx-card-meta">' + svgEsc(PLAN.cardMeta[state.lang]) + '</span></span><span class="hx-status' + (openCount === PLAN.sections.length ? ' is-done' : '') + '">' + (openCount ? svgEsc(PLAN.open[state.lang]) : svgEsc(PLAN.locked[state.lang])) + '</span></button>';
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
    if (v.name === 'plan') body = renderPlan();
    document.getElementById('main').innerHTML = body;
    document.getElementById('foot').textContent = (state.lang === 'ar' ? 'النسخة 1.0، محدثة 13 ديسمبر 2026. المحتوى مبني على CXC 1-1969 تنقيح 2022 و ISO 22000:2018 و ISO 9001:2026 وقرارات هيئة سلامة الغذاء. ' : 'Version 1.0, updated 13 December 2026. Content follows CXC 1-1969 (2022), ISO 22000:2018, ISO 9001:2026 and NFSA decrees. ') + u.saved;
}
document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-go],[data-action],[data-pick],[data-rate],[data-stage],[data-addrow],[data-delrow]');
    if (!el) return;
    var goAttr = el.getAttribute('data-go');
    if (goAttr) {
        if (goAttr === 'home' || goAttr === 'forms' || goAttr === 'glossary' || goAttr === 'sources' || goAttr === 'skills' || goAttr === 'project' || goAttr === 'plan') return go({ name: goAttr });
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
    c2: [{ t: 'fivewhy', data: FIVEWHY }, { t: 'fishbone', data: FISH }],
    ci2: [{ t: 'fishbone', data: FISH }, { t: 'histogram', data: HIST }, { t: 'pareto', data: PARETO }, { t: 'scatter', data: SCATTER }],
    ci3: [{ t: 'control', data: CONTROL }],
    r2: [{ t: 'riskmatrix', data: RISKMATRIX }],
    ci5: [{ t: 'fmea', data: FMEA }],
    a1: [{ t: 'checklist', data: CHECKLIST }],
    s4: [{ t: 'flowchart', data: FLOW }],
    s5: [{ t: 'flowchart', data: FLOW }]
};
var PROJECT_FLOW = { t: 'flowchart', data: FLOW };


/* ============================================================
   Worked examples of the quality tools (SVG / CSS, offline)
   ============================================================ */
function svgWrap(w, h, inner, label, cls) {
    return '<div class="hx-svgwrap ' + (cls || '') + '"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + svgEsc(label) + '">' + inner + '</svg></div>';
}
function legendDot(color, text) { return '<span class="hx-leg"><i style="background:' + color + '"></i>' + svgEsc(text) + '</span>'; }

var FIVEWHY = {
    title: pair('مثال منفّذ: 5 Whys على شكوى قطعة بلاستيك في الجبن', 'Worked example: 5 Whys on a plastic piece complaint in cheese'),
    problem: pair('المشكلة: العميل لقى قطعة بلاستيك صغيرة في عبوة موتزاريلا 2 كجم.', 'Problem: a customer found a small plastic piece in a 2 kg mozzarella pack.'),
    chain: [
        { q: pair('ليه لقينا قطعة بلاستيك في المنتج؟', 'Why did we find a plastic piece in the product?'), a: pair('لأن جزء من كشاط السير اتكسر وسقط على الخط.', 'Because part of the conveyor scraper broke and fell onto the line.') },
        { q: pair('ليه الكشاط اتكسر؟', 'Why did the scraper break?'), a: pair('لأنه كان مستهلك وعدّى عمره الافتراضي.', 'Because it was worn out and past its service life.') },
        { q: pair('ليه ما اتغيرش في وقته؟', 'Why was it not replaced in time?'), a: pair('لأن جدول الصيانة الوقائية ما كانش بيغطي الكشاطات.', 'Because the preventive maintenance schedule did not cover the scrapers.') },
        { q: pair('ليه ما كانش مغطيها؟', 'Why did the schedule not cover them?'), a: pair('لأن نطاق الخطة اتعمل من كتالوج المورد مش من تحليل مخاطر الخط.', 'Because the plan scope was built from the supplier catalogue, not from the line hazard analysis.') },
        { q: pair('ليه لسه ما اتصححش لحد دلوقتي؟', 'Why is that still not corrected?'), a: pair('لأن المراجعة السنوية للخطة بتراجع التنفيذ بس، ومش بتراجع النطاق.', 'Because the annual review checks execution only, not the scope.') }
    ],
    root: pair('السبب الجذري: نطاق خطة الصيانة الوقائية مش مبني على تحليل مخاطر الخط، ومفيش مراجعة دورية لنطاقه.', 'Root cause: the preventive maintenance scope is not built from the line hazard analysis, and nothing reviews that scope periodically.'),
    actionTitle: pair('الإجراء (CAPA)', 'Action (CAPA)'),
    actions: [
        pair('توسيع نطاق الخطة ليشمل كل أجزاء التلامس القابلة للكسر (كشاطات، سكاكين، حشوات).', 'Extend the plan scope to every breakable contact part (scrapers, blades, gaskets).'),
        pair('فحص شهري موثق للكشاطات مع صورة وتوقيع.', 'Documented monthly scraper inspection with photo and signature.'),
        pair('مراجعة سنوية لنطاق الخطة نفسها، مش تنفيذها بس.', 'Annual review of the plan scope itself, not only its execution.'),
        pair('تحديث سجل المخاطر وتحليل المخاطر ببند الأجسام الصلبة.', 'Update the hazard analysis and risk register with the foreign body item.')
    ],
    verify: pair('التحقق: 3 شهور بدون شكاوى أجسام غريبة + مراجعة سجل الفحص الشهري في التدقيق الداخلي القادم.', 'Verification: three months with no foreign body complaints, plus the monthly inspection log reviewed in the next internal audit.')
};

function renderFiveWhy(b) {
    var d = b.data || FIVEWHY;
    var rows = d.chain.map(function (step, i) {
        var last = i === d.chain.length - 1;
        return '<div class="hx-why' + (last ? ' is-root' : '') + '"><div class="hx-why-num">' + (i + 1) + '</div>' +
            '<div class="hx-why-body"><div class="hx-why-q">' + svgEsc(step.q[state.lang]) + '</div>' +
            '<div class="hx-why-a">' + svgEsc(step.a[state.lang]) + '</div></div></div>';
    }).join('<div class="hx-why-link" aria-hidden="true">↓</div>');
    var acts = d.actions.map(function (a) { return '<li>' + svgEsc(a[state.lang]) + '</li>'; }).join('');
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        '<p class="hx-diagram-lead">' + svgEsc(d.problem[state.lang]) + '</p>' +
        '<div class="hx-whyflow">' + rows + '</div>' +
        '<div class="hx-root"><div class="hx-root-head">' + svgEsc(d.root[state.lang]) + '</div></div>' +
        '<div class="hx-diagram-sub">' + svgEsc(d.actionTitle[state.lang]) + '</div><ul class="hx-actions">' + acts + '</ul>' +
        '<div class="hx-scrollhint">' + svgEsc(d.verify[state.lang]) + '</div></div>';
}

var CHECKLIST = {
    title: pair('قائمة فحص تدقيق داخلي متعبّية (مقتطف)', 'Completed internal audit checklist (extract)'),
    lead: pair('8 بنود من قائمة تدقيق على خط الموتزاريلا، متعبّية بعلامات. بند واحد واقع (✗) وهو اللي بيتحول لعدم مطابقة.', 'Eight items from a mozzarella line audit checklist, marked. One item failed (✗) and becomes a nonconformity.'),
    items: [
        { area: pair('مباني', 'Buildings'), text: pair('الحوائط والأرضيات سليمة وبدون شروخ أو تقشير.', 'Walls and floors intact, no cracks or peeling.'), ok: true },
        { area: pair('مباني', 'Buildings'), text: pair('فتحات التهوية بشبك سليم وبدون فتحات للدخول.', 'Ventilation openings screened, no entry points.'), ok: true },
        { area: pair('معدات', 'Equipment'), text: pair('أسطح التلامس من ستانلس 316 ونظيفة بعد CIP.', 'Contact surfaces stainless 316 and clean after CIP.'), ok: true },
        { area: pair('معايرة', 'Calibration'), text: pair('كل أجهزة القياس الحرجة معايرة وفي تاريخها.', 'All critical measuring devices calibrated and in date.'), ok: false,
            note: pair('مقياس pH متأخر شهرين عن المعايرة (آخر معايرة 2026-08).', 'pH meter two months past calibration (last calibrated 2026-08).') },
        { area: pair('نظافة', 'Hygiene'), text: pair('سجل التنظيف اليومي موقّع ومكتمل.', 'Daily cleaning record signed and complete.'), ok: true },
        { area: pair('حساسية', 'Allergens'), text: pair('خط إنتاج خالي من مسببات حساسية غير معلنة، وتغيير المنتج موثق.', 'Line free of undeclared allergens, product changeover documented.'), ok: true },
        { area: pair('تدريب', 'Training'), text: pair('كل العاملين على الخط عندهم تدريب موثق على الهاسب.', 'All line staff have documented HACCP training.'), ok: true },
        { area: pair('سجلات', 'Records'), text: pair('سجلات نقاط التحكم الحرجة مكتملة وموقعة للوردية.', 'CCP records complete and signed for the shift.'), ok: true }
    ],
    result: pair('النتيجة: 7 بنود مطابقة وبند واحد غير مطابق. البند الواقع بيتسجل كعدم مطابقة تصحيحية مع موعد إغلاق ومسؤول.', 'Result: seven items conform, one does not. The failed item is logged as a corrective nonconformity with an owner and a closing date.')
};

function renderChecklist(b) {
    var d = b.data || CHECKLIST;
    var rows = d.items.map(function (it) {
        return '<li class="hx-check' + (it.ok ? ' is-ok' : ' is-bad') + '">' +
            '<span class="hx-check-mark" aria-hidden="true">' + (it.ok ? '✓' : '✗') + '</span>' +
            '<span class="hx-check-body"><span class="hx-check-area">' + svgEsc(it.area[state.lang]) + '</span>' +
            '<span class="hx-check-text">' + svgEsc(it.text[state.lang]) + '</span>' +
            (it.note ? '<span class="hx-check-note">' + svgEsc(it.note[state.lang]) + '</span>' : '') + '</span></li>';
    }).join('');
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        '<p class="hx-diagram-lead">' + svgEsc(d.lead[state.lang]) + '</p>' +
        '<ul class="hx-checklist">' + rows + '</ul>' +
        '<div class="hx-scrollhint">' + svgEsc(d.result[state.lang]) + '</div></div>';
}

var HIST = {
    title: pair('مدرج تكراري: أوزان عبوات 2 كجم (54 عبوة)', 'Histogram: 2 kg pack weights (54 packs)'),
    target: pair('الهدف 2.00 كجم', 'Target 2.00 kg'),
    meanLabel: pair('المتوسط 1.98 كجم', 'Mean 1.98 kg'),
    xTitle: pair('الوزن (كجم)', 'Weight (kg)'),
    yTitle: pair('عدد العبوات', 'Packs'),
    note: pair('المدرج منزاح ناحية الأقل: المتوسط 1.98 كجم، يعني 20 جرام تحت الهدف، وفيه عبوات تحت الحد الأدنى. ده انزياح في الضبط مش مجرد عشوائية، فالتصرف هو ضبط ماكينة التعبئة مش شد الحزام بس.', 'The histogram is shifted low: mean 1.98 kg, 20 g under target, with packs below the lower limit. That is a setting shift, not random spread, so the action is to adjust the filler, not just tighten the belt.'),
    bins: [{ x: '1.94', n: 4 }, { x: '1.96', n: 11 }, { x: '1.98', n: 19 }, { x: '2.00', n: 13 }, { x: '2.02', n: 5 }, { x: '2.04', n: 2 }, { x: '2.06', n: 0 }],
    meanIndex: 2
};

function renderHistogram(b) {
    var d = b.data || HIST;
    var W = 420, H = 270, left = 34, right = 404, top = 24, bottom = 214;
    var max = 20, plotW = right - left, plotH = bottom - top;
    var bw = plotW / d.bins.length, gap = 8;
    var g = '';
    for (var t = 0; t <= max; t += 5) {
        var y = bottom - (t / max) * plotH;
        g += '<line x1="' + left + '" y1="' + y + '" x2="' + right + '" y2="' + y + '" stroke="var(--c-line)" stroke-width="1"/>' +
            '<text x="' + (left - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="var(--c-text-3)">' + t + '</text>';
    }
    d.bins.forEach(function (bin, i) {
        var x = left + i * bw + gap / 2, w = bw - gap;
        var h = (bin.n / max) * plotH;
        var fill = i === d.meanIndex ? 'var(--c-accent)' : 'var(--c-brand-2)';
        if (bin.n) g += '<rect x="' + x + '" y="' + (bottom - h) + '" width="' + w + '" height="' + h + '" rx="3" fill="' + fill + '"/>';
        g += '<text x="' + (x + w / 2) + '" y="' + (bottom - h - 4) + '" text-anchor="middle" font-size="10" fill="var(--c-text-2)">' + (bin.n || '') + '</text>';
        g += '<text x="' + (x + w / 2) + '" y="' + (bottom + 14) + '" text-anchor="middle" font-size="9.5" fill="var(--c-text-3)">' + bin.x + '</text>';
    });
    var tx = left + (2 / 7) * plotW + bw / 2;
    g += '<line x1="' + tx + '" y1="' + top + '" x2="' + tx + '" y2="' + bottom + '" stroke="var(--c-err)" stroke-width="1.5" stroke-dasharray="4 3"/>';
    g += '<text x="' + tx + '" y="' + (top - 8) + '" text-anchor="middle" font-size="9.5" fill="var(--c-err)">' + svgEsc(d.target[state.lang]) + '</text>';
    g += '<line x1="' + left + '" y1="' + bottom + '" x2="' + right + '" y2="' + bottom + '" stroke="var(--c-line-strong)" stroke-width="1.5"/>';
    g += '<text x="' + ((left + right) / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="10" fill="var(--c-text-3)">' + svgEsc(d.xTitle[state.lang]) + '</text>';
    g += '<text x="12" y="' + (top + plotH / 2) + '" text-anchor="middle" font-size="10" fill="var(--c-text-3)" transform="rotate(-90 12 ' + (top + plotH / 2) + ')">' + svgEsc(d.yTitle[state.lang]) + '</text>';
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        svgWrap(W, H, g, d.title[state.lang]) +
        '<div class="hx-legend">' + legendDot('var(--c-brand-2)', state.lang === 'ar' ? 'عبوات' : 'packs') + legendDot('var(--c-accent)', d.meanLabel[state.lang]) + '</div>' +
        '<div class="hx-scrollhint">' + svgEsc(d.note[state.lang]) + '</div></div>';
}

var PARETO = {
    title: pair('باريتو: أسباب شكاوى مصنع الجبن (100 شكوى)', 'Pareto: cheese plant complaint causes (100 complaints)'),
    note: pair('أول تلات أسباب = 85% من الشكاوى، والطعم اللاذع لوحده 62%. يعني معالجة الطعم اللاذع (بادئ/حموضة/تبريد) بتغطي أكبر جزء من المشكلة قبل أي حاجة تانية.', 'The first three causes account for 85% of complaints, and sharp taste alone is 62%. Fixing sharp taste (starter, acidity, cooling) covers most of the problem before anything else.'),
    cumTitle: pair('التراكمي %', 'Cumulative %'),
    items: [{ name: pair('طعم لاذع', 'Sharp taste'), n: 62 }, { name: pair('قوام/تكتل', 'Body/lumps'), n: 14 }, { name: pair('لون', 'Colour'), n: 9 }, { name: pair('رائحة', 'Odour'), n: 8 }, { name: pair('تعبئة', 'Packaging'), n: 4 }, { name: pair('أخرى', 'Other'), n: 3 }]
};

function renderPareto(b) {
    var d = b.data || PARETO;
    var W = 420, H = 280, left = 34, right = 386, top = 26, bottom = 214;
    var plotW = right - left, plotH = bottom - top;
    var total = d.items.reduce(function (n, i) { return n + i.n; }, 0);
    var max = Math.max.apply(null, d.items.map(function (i) { return i.n; }));
    var bw = plotW / d.items.length, gap = 10;
    var g = '', cum = 0, pts = [];
    for (var p = 0; p <= 100; p += 20) {
        var y = bottom - (p / 100) * plotH;
        g += '<line x1="' + left + '" y1="' + y + '" x2="' + right + '" y2="' + y + '" stroke="var(--c-line)" stroke-width="1"/>' +
            '<text x="' + (left - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="9.5" fill="var(--c-text-3)">' + p + '</text>';
    }
    d.items.forEach(function (it, i) {
        var x = left + i * bw + gap / 2, w = bw - gap, h = (it.n / max) * plotH;
        g += '<rect x="' + x + '" y="' + (bottom - h) + '" width="' + w + '" height="' + h + '" rx="3" fill="var(--c-brand-2)"/>';
        g += '<text x="' + (x + w / 2) + '" y="' + (bottom - h - 4) + '" text-anchor="middle" font-size="10" fill="var(--c-text-2)">' + it.n + '</text>';
        var label = it.name[state.lang];
        g += '<text x="' + (x + w / 2) + '" y="' + (bottom + 26) + '" text-anchor="middle" font-size="9" fill="var(--c-text-3)">' + svgEsc(label.slice(0, 9)) + '</text>';
        cum += it.n;
        pts.push([x + w / 2, bottom - (cum / total) * plotH]);
    });
    g += '<polyline fill="none" stroke="var(--c-accent)" stroke-width="2" points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/>';
    pts.forEach(function (p) { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.5" fill="var(--c-accent)"/>'; });
    var y80 = bottom - 0.8 * plotH;
    g += '<line x1="' + left + '" y1="' + y80 + '" x2="' + right + '" y2="' + y80 + '" stroke="var(--c-err)" stroke-width="1.2" stroke-dasharray="4 3"/>';
    g += '<text x="' + (right - 2) + '" y="' + (y80 - 5) + '" text-anchor="end" font-size="9.5" fill="var(--c-err)">80%</text>';
    g += '<line x1="' + left + '" y1="' + bottom + '" x2="' + right + '" y2="' + bottom + '" stroke="var(--c-line-strong)" stroke-width="1.5"/>';
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        svgWrap(W, H, g, d.title[state.lang]) +
        '<div class="hx-legend">' + legendDot('var(--c-brand-2)', state.lang === 'ar' ? 'عدد الشكاوى' : 'complaints') + legendDot('var(--c-accent)', d.cumTitle[state.lang]) + '</div>' +
        '<div class="hx-scrollhint">' + svgEsc(d.note[state.lang]) + '</div></div>';
}

var SCATTER = {
    title: pair('مخطط تشتت: حرارة البسترة × نتيجة الاختبار الميكروبي', 'Scatter: pasteurisation temperature vs microbiological result'),
    xTitle: pair('حرارة البسترة (°م)', 'Pasteurisation temperature (°C)'),
    yTitle: pair('النتيجة (log TPC)', 'Result (log TPC)'),
    note: pair('الاتجاه واضح: كل ما الحرارة تقرب من 72°م أو تعديها، النتيجة الميكروبية تنزل تحت الحد. النقطة الشاذة (74.5°م مع نتيجة عالية) مش بتكسر العلاقة، بس بتقول إن فيه سبب تاني في الدفعة دي: تلوث بعد البسترة من خط التعبئة. ده اللي بيتحقق منه بالعينات البيئية.', 'The trend is clear: as the temperature reaches or passes 72°C the microbiological result drops below the limit. The outlier (74.5°C with a high result) does not break the relationship; it points to a second cause in that batch: post-pasteurisation contamination from the filling line, which is what environmental samples check.'),
    points: [[70.1, 4.6], [70.4, 4.3], [70.8, 4.5], [71.0, 4.0], [71.3, 3.9], [71.6, 3.4], [71.9, 3.6], [72.0, 2.8], [72.2, 2.6], [72.5, 2.9], [72.9, 2.2], [73.2, 2.4], [73.6, 1.9], [74.0, 2.1], [74.5, 4.2]],
    limitY: 3.0,
    limitLabel: pair('الحد الميكروبي', 'Micro limit'),
    xMin: 69.5, xMax: 75, yMin: 1.5, yMax: 5
};

function renderScatter(b) {
    var d = b.data || SCATTER;
    var W = 420, H = 280, left = 40, right = 400, top = 24, bottom = 218;
    var plotW = right - left, plotH = bottom - top;
    function sx(v) { return left + (v - d.xMin) / (d.xMax - d.xMin) * plotW; }
    function sy(v) { return bottom - (v - d.yMin) / (d.yMax - d.yMin) * plotH; }
    var g = '';
    for (var v = 70; v <= 75; v++) {
        g += '<line x1="' + sx(v) + '" y1="' + top + '" x2="' + sx(v) + '" y2="' + bottom + '" stroke="var(--c-line)" stroke-width="1"/>' +
            '<text x="' + sx(v) + '" y="' + (bottom + 14) + '" text-anchor="middle" font-size="9.5" fill="var(--c-text-3)">' + v + '</text>';
    }
    for (var yv = 2; yv <= 5; yv++) {
        g += '<line x1="' + left + '" y1="' + sy(yv) + '" x2="' + right + '" y2="' + sy(yv) + '" stroke="var(--c-line)" stroke-width="1"/>' +
            '<text x="' + (left - 6) + '" y="' + (sy(yv) + 4) + '" text-anchor="end" font-size="9.5" fill="var(--c-text-3)">' + yv + '</text>';
    }
    d.points.forEach(function (pt) {
        var outlier = pt[1] > d.limitY && pt[0] > 73;
        g += '<circle cx="' + sx(pt[0]) + '" cy="' + sy(pt[1]) + '" r="4" fill="' + (outlier ? 'var(--c-err)' : 'var(--c-brand)') + '" opacity="0.85"/>';
    });
    g += '<line x1="' + left + '" y1="' + sy(d.limitY) + '" x2="' + right + '" y2="' + sy(d.limitY) + '" stroke="var(--c-accent)" stroke-width="1.4" stroke-dasharray="5 3"/>';
    g += '<text x="' + (right - 2) + '" y="' + (sy(d.limitY) - 5) + '" text-anchor="end" font-size="9.5" fill="var(--c-accent)">' + svgEsc(d.limitLabel[state.lang]) + '</text>';
    g += '<line x1="' + left + '" y1="' + bottom + '" x2="' + right + '" y2="' + bottom + '" stroke="var(--c-line-strong)" stroke-width="1.5"/>';
    g += '<text x="' + ((left + right) / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="10" fill="var(--c-text-3)">' + svgEsc(d.xTitle[state.lang]) + '</text>';
    g += '<text x="12" y="' + (top + plotH / 2) + '" text-anchor="middle" font-size="10" fill="var(--c-text-3)" transform="rotate(-90 12 ' + (top + plotH / 2) + ')">' + svgEsc(d.yTitle[state.lang]) + '</text>';
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        svgWrap(W, H, g, d.title[state.lang]) +
        '<div class="hx-legend">' + legendDot('var(--c-brand)', state.lang === 'ar' ? 'دفعة' : 'batch') + legendDot('var(--c-err)', state.lang === 'ar' ? 'نقطة شاذة' : 'outlier') + '</div>' +
        '<div class="hx-scrollhint">' + svgEsc(d.note[state.lang]) + '</div></div>';
}

var CONTROL = {
    title: pair('خريطة تحكم: نسبة الدهون في الموتزاريلا (12 نقطة)', 'Control chart: fat content in mozzarella (12 points)'),
    yTitle: pair('الدهون %', 'Fat %'),
    meanLabel: pair('المتوسط', 'Mean'),
    note: pair('النقطة 9 طلعت فوق الحد الأعلى للتحكم (UCL) بس لسه جوّه المواصفة، وده الفرق بين التحكم والمطابقة: المواصفة بتقول مسموح، وخريطة التحكم بتقول العملية خرجت عن سلوكها الطبيعي. السبب كان خلل في مزج القشدة لمدة وردية، والإجراء إعادة ضبط الخلاط وتوثيق الحدث، ورجعت العملية للتحكم من غير ما يخرج منتج غير مطابق.', 'Point 9 went above the upper control limit but stayed inside the specification. That is the difference between control and conformance: the spec says allowed, the chart says the process left its normal behaviour. The cause was a cream blending fault lasting one shift; the action was to reset the mixer and document the event, and the process returned to control without any out-of-spec product.'),
    values: [3.6, 3.4, 3.7, 3.5, 3.8, 3.3, 3.6, 3.5, 4.6, 3.6, 3.4, 3.5],
    mean: 3.55, ucl: 4.15, lcl: 2.95, outlierIndex: 8
};

function renderControl(b) {
    var d = b.data || CONTROL;
    var W = 420, H = 270, left = 40, right = 400, top = 24, bottom = 214;
    var plotW = right - left, plotH = bottom - top;
    var yMin = 2.6, yMax = 5.0;
    function sy(v) { return bottom - (v - yMin) / (yMax - yMin) * plotH; }
    function sx(i) { return left + (i / (d.values.length - 1)) * plotW; }
    var g = '';
    [[d.ucl, 'UCL', 'var(--c-err)'], [d.mean, svgEsc(d.meanLabel[state.lang]), 'var(--c-brand)'], [d.lcl, 'LCL', 'var(--c-err)']].forEach(function (line) {
        g += '<line x1="' + left + '" y1="' + sy(line[0]) + '" x2="' + right + '" y2="' + sy(line[0]) + '" stroke="' + line[2] + '" stroke-width="1.3" stroke-dasharray="5 3"/>';
        g += '<text x="' + (left - 4) + '" y="' + (sy(line[0]) - 4) + '" text-anchor="end" font-size="9" fill="' + line[2] + '">' + line[1] + '</text>';
    });
    var pts = d.values.map(function (v, i) { return [sx(i), sy(v)]; });
    g += '<polyline fill="none" stroke="var(--c-brand-2)" stroke-width="1.8" points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/>';
    pts.forEach(function (p, i) {
        var out = i === d.outlierIndex;
        g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (out ? 5 : 3) + '" fill="' + (out ? 'var(--c-err)' : 'var(--c-brand)') + '"/>';
        g += '<text x="' + p[0] + '" y="' + (bottom + 14) + '" text-anchor="middle" font-size="9" fill="var(--c-text-3)">' + (i + 1) + '</text>';
        if (out) g += '<text x="' + p[0] + '" y="' + (p[1] - 10) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--c-err)">' + d.values[i].toFixed(1) + '</text>';
    });
    g += '<line x1="' + left + '" y1="' + bottom + '" x2="' + right + '" y2="' + bottom + '" stroke="var(--c-line-strong)" stroke-width="1.5"/>';
    g += '<text x="12" y="' + (top + plotH / 2) + '" text-anchor="middle" font-size="10" fill="var(--c-text-3)" transform="rotate(-90 12 ' + (top + plotH / 2) + ')">' + svgEsc(d.yTitle[state.lang]) + '</text>';
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        svgWrap(W, H, g, d.title[state.lang]) +
        '<div class="hx-scrollhint">' + svgEsc(d.note[state.lang]) + '</div></div>';
}

var RISKMATRIX = {
    title: pair('مصفوفة مخاطر 5×5: برامجك الأساسية على خط الموتزاريلا', '5x5 risk matrix: your prerequisite programmes on the mozzarella line'),
    lead: pair('المحور الأفقي شدة الضرر (1 بسيط – 5 كارثي)، والرأسي احتمال الحدوث (1 نادر – 5 متوقع). كل رقم على الخريطة هو مخاطرة من الجدول تحت.', 'Horizontal axis is severity (1 minor to 5 catastrophic), vertical is likelihood (1 rare to 5 expected). Each number on the grid is a risk from the list below.'),
    axes: { x: pair('الشدة', 'Severity'), y: pair('الاحتمال', 'Likelihood') },
    scale: [1, 2, 3, 4, 5],
    risks: [
        { id: 1, l: 2, s: 5, name: pair('تلوث بجسم صلب من كشاط مكسور', 'Foreign body from a broken scraper'), band: 'high' },
        { id: 2, l: 3, s: 4, name: pair('فشل البسترة (حرارة منخفضة)', 'Pasteurisation failure (low temperature)'), band: 'high' },
        { id: 3, l: 4, s: 3, name: pair('انحراف وزن العبوة', 'Pack weight drift'), band: 'med' },
        { id: 4, l: 3, s: 2, name: pair('خطأ ملصق على عبوة واحدة', 'Label error on a single pack'), band: 'med' },
        { id: 5, l: 1, s: 5, name: pair('تلوث بليستيريا في غرفة التعبئة', 'Listeria contamination in the filling room'), band: 'med' },
        { id: 6, l: 5, s: 1, name: pair('تأخر تسجيل درجة حرارة', 'Late temperature recording'), band: 'low' }
    ],
    bandNames: { high: pair('عالية', 'High'), med: pair('متوسطة', 'Medium'), low: pair('منخفضة', 'Low') },
    note: pair('الأولوية للأرقام في النطاق الأحمر: 1 و2. المخاطرة 5 احتمالها نادر لكن شدتها كارثية، فبنتعامل معاها ببرنامج مراقبة بيئية مش بانتظار حدوثها.', 'Priority goes to the red band: risks 1 and 2. Risk 5 is rare but catastrophic, so it is handled by an environmental monitoring programme rather than waiting for it to happen.')
};

function renderRiskMatrix(b) {
    var d = b.data || RISKMATRIX;
    function cell(l, s) {
        var score = l * s;
        var cls = score >= 12 ? 'is-high' : score >= 6 ? 'is-med' : 'is-low';
        var ids = d.risks.filter(function (r) { return r.l === l && r.s === s; }).map(function (r) { return r.id; });
        var chips = ids.map(function (id) { return '<span class="hx-risk-chip">' + id + '</span>'; }).join('');
        return '<div class="hx-risk-cell ' + cls + '">' + (chips || '<span class="hx-risk-score">' + score + '</span>') + '</div>';
    }
    var grid = '';
    for (var l = 5; l >= 1; l--) {
        grid += '<div class="hx-risk-rowlabel">' + l + '</div>';
        for (var s2 = 1; s2 <= 5; s2++) grid += cell(l, s2);
    }
    grid += '<div class="hx-risk-rowlabel"></div>';
    d.scale.forEach(function (s3) { grid += '<div class="hx-risk-collabel">' + s3 + '</div>'; });
    var list = d.risks.map(function (r) {
        return '<li><span class="hx-risk-id">' + r.id + '</span><span class="hx-risk-name">' + svgEsc(r.name[state.lang]) + '</span><span class="hx-risk-band ' + r.band + '">' + svgEsc(d.bandNames[r.band][state.lang]) + '</span></li>';
    }).join('');
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        '<p class="hx-diagram-lead">' + svgEsc(d.lead[state.lang]) + '</p>' +
        '<div class="hx-risk"><div class="hx-risk-yaxis">' + svgEsc(d.axes.y[state.lang]) + '</div><div class="hx-risk-grid">' + grid + '</div></div>' +
        '<div class="hx-risk-xaxis">' + svgEsc(d.axes.x[state.lang]) + '</div>' +
        '<ul class="hx-risklist">' + list + '</ul>' +
        '<div class="hx-scrollhint">' + svgEsc(d.note[state.lang]) + '</div></div>';
}

var FMEA = {
    title: pair('FMEA: ترتيب أنماط الفشل بـ RPN (S×O×D)', 'FMEA: failure modes ranked by RPN (S x O x D)'),
    lead: pair('S شدة الأثر، O احتمال الحدوث، D صعوبة الاكتشاف. RPN = S×O×D، والترتيب تنازلي عشان الإجراءات تبدأ بالأعلى.', 'S is severity, O is occurrence, D is detection difficulty. RPN = S x O x D, sorted descending so actions start at the top.'),
    head: [pair('نمط الفشل', 'Failure mode'), 'S', 'O', 'D', 'RPN', pair('الإجراء', 'Action')],
    rows: [
        { mode: pair('كشف المعادن ما بيكشفش الشظية الصغيرة', 'Metal detector misses a small fragment'), s: 9, o: 4, d: 6, act: pair('اختبار الجهاز كل وردية بقطع اختبار + معايرة ربع سنوية', 'Challenge the detector every shift + quarterly calibration') },
        { mode: pair('بسترة بحرارة أقل من الحد', 'Pasteurisation below the limit'), s: 10, o: 2, d: 2, act: pair('صمام رجوع أوتوماتيك + إنذار مسجل', 'Automatic flow diversion + recorded alarm') },
        { mode: pair('ملصق بعلامة حساسية غلط', 'Wrong allergen label'), s: 9, o: 2, d: 3, act: pair('مسح إلكتروني للملصق قبل التعبئة', 'Electronic label scan before filling') },
        { mode: pair('وزن العبوة أقل من الحد', 'Pack underweight'), s: 4, o: 4, d: 1, act: pair('فحص وزن كل 30 دقيقة + ضبط الماكينة', 'Weight check every 30 minutes + filler adjustment') },
        { mode: pair('شرش زايد في القالب', 'Excess whey in the mould'), s: 3, o: 3, d: 2, act: pair('ضبط زمن التقطيع والتحريك', 'Adjust cutting and stirring time') }
    ],
    note: pair('أعلى RPN (216) لم يتم تجاهله لأنه مش أعلى شدة: الشدة 9 والاكتشاف ضعيف (D=6)، فالإجراء ركّز على الاكتشاف: اختبار كل وردية بدل الشهري.', 'The highest RPN (216) is not the highest severity item: severity 9 with weak detection (D=6), so the action targets detection by moving from monthly to per-shift challenges.')
};

function renderFmea(b) {
    var d = b.data || FMEA;
    var rows = d.rows.map(function (r) {
        var rpn = r.s * r.o * r.d;
        return '<tr class="' + (rpn >= 150 ? 'is-hot' : '') + '"><td>' + svgEsc(r.mode[state.lang]) + '</td><td>' + r.s + '</td><td>' + r.o + '</td><td>' + r.d + '</td><td class="hx-rpn">' + rpn + '</td><td>' + svgEsc(r.act[state.lang]) + '</td></tr>';
    }).join('');
    return '<div class="hx-diagram"><div class="hx-diagram-title">' + svgEsc(d.title[state.lang]) + '</div>' +
        '<p class="hx-diagram-lead">' + svgEsc(d.lead[state.lang]) + '</p>' +
        '<div class="tablewrap"><table class="plain hx-fmea"><thead><tr>' + d.head.map(function (h) { return '<th>' + svgEsc(typeof h === 'string' ? h : h[state.lang]) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="hx-scrollhint">' + svgEsc(d.note[state.lang]) + '</div></div>';
}


/* ============================================================
   Worked HACCP plan — reference answer, unlocked by project stage
   ============================================================ */
function r(r1, r2, r3, r4) { return [r1, r2, r3, r4]; }

var PLAN = {
    title: pair('خطة هاسب منفّذة — مصنع النيل للألبان', 'Worked HACCP plan — El-Nile Dairy'),
    cardMeta: pair('إجابة مرجعية كاملة على خط الموتزاريلا. كل قسم بيفتح بعد تسليم المرحلة اللي بتبنيه في المشروع.', 'A complete reference answer for the mozzarella line. Each section opens after you submit the project stage that builds it.'),
    open: pair('افتح', 'Open'),
    locked: pair('مقفول', 'Locked'),
    intro: pair('دي خطة هاسب كاملة متعبّية على خط موتزاريلا مجهزة للبيتزا، عبوة 2 كجم. مش نموذج فاضي: كل جدول فيه قرار وأرقام. استخدمها للمقارنة بعد ما تسلّم المرحلة بتاعتك، عشان تشوف الفرق بين اللي كتبته واللي المفروض يكون موجود.', 'This is a complete HACCP plan filled in for a pizza-style mozzarella line, 2 kg packs. It is not a blank template: every table carries a decision and numbers. Use it to compare after you submit your own stage, to see the difference between what you wrote and what should be there.'),
    lockNote: pair('القسم ده بيتربط بالمرحلة: ', 'This section belongs to stage: '),
    lockedHint: pair('سلّم المرحلة الأول، وبعدها القسم يفتح تلقائي كمقارنة.', 'Submit that stage first; the section then opens automatically as a comparison.'),
    sections: []
};

PLAN.sections = [
    { id: 'pl1', stage: 'p1', title: pair('1. وصف المنتج والاستخدام المقصود', '1. Product description and intended use'),
      blocks: [
        { t: 'table', caption: pair('ورقة وصف المنتج', 'Product description sheet'),
          head: [pair('البند', 'Item'), pair('القيمة', 'Value'), pair('المصدر', 'Source')],
          rows: [
            [pair('اسم المنتج', 'Product name'), pair('جبن موتزاريلا مجهزة للبيتزا، عبوة 2 كجم', 'Pizza-style mozzarella, 2 kg pack'), pair('مواصفة المنتج', 'Product specification')],
            [pair('التركيب', 'Composition'), pair('حليب بقري طازج، ملح، منفحة، بادئات، ماء تمليح', 'Fresh cow milk, salt, rennet, starter cultures, brining water'), pair('تركيبة معتمدة', 'Approved recipe')],
            [pair('pH', 'pH'), pair('5.2 – 5.6', '5.2 – 5.6'), pair('تحليل معملي لكل دفعة', 'Lab test per batch')],
            [pair('النشاط المائي', 'Water activity'), pair('0.96 – 0.98', '0.96 – 0.98'), pair('تحليل دوري', 'Periodic test')],
            [pair('الصلاحية', 'Shelf life'), pair('21 يوم على 4°م', '21 days at 4°C'), pair('دراسة صلاحية موثقة', 'Documented shelf-life study')],
            [pair('التعبئة', 'Packaging'), pair('عبوة PE 2 كجم، غطاء محكم، غاز معدل اختياري', '2 kg PE pack, tight lid, optional modified atmosphere'), pair('مواصفة التغليف', 'Packaging specification')],
            [pair('التخزين والتوزيع', 'Storage and distribution'), pair('4°م ±1، سلسلة تبريد كاملة', '4°C ±1, full cold chain'), pair('خطة التوزيع', 'Distribution plan')],
            [pair('الاستخدام المقصود', 'Intended use'), pair('يُذاب على البيتزا ويُستهلك مطبوخًا، مش للأكل المباشر من العبوة', 'Melted on pizza and eaten cooked, not eaten straight from the pack'), pair('بيان الاستخدام', 'Intended-use statement')],
            [pair('المستخدمون', 'Consumers'), pair('عامة الجمهور، بما فيهم الأطفال وكبار السن', 'General public, including children and elderly'), pair('تقييم الفئة الحساسة', 'Sensitive group assessment')],
            [pair('مسببات الحساسية', 'Allergens'), pair('ألبان (لاكتوز) — تُعلن على البطاقة', 'Milk (lactose), declared on the label'), pair('بطاقة المنتج', 'Product label')]
          ] },
        { t: 'note', tone: 'note', title: pair('ليه البند ده مهم', 'Why this matters'), ar: 'كل صف هنا بيتحول لسؤال في تحليل المخاطر: الصلاحية 21 يوم معناها إن نمو الليستيريا في التبريد لازم يتحسب، والنشاط المائي العالي معناه إن المنتج غذاء قابل للنمو الميكروبي، والاستخدام «مطبوخ» بيقلل خطر الاستهلاك المباشر بس ما بيلغيهوش لأن التلوث ممكن يحصل بعد الطبخ على البيتزا.', en: 'Every row here becomes a question in the hazard analysis: a 21-day shelf life means Listeria growth in chilled storage has to be assessed, the high water activity means the product supports microbial growth, and the cooked use reduces but does not remove the risk, because contamination can happen after the pizza is baked.' }
      ] },
    { id: 'pl2', stage: 'p1', title: pair('2. مخطط سير العملية', '2. Process flow diagram'),
      blocks: [
        { t: 'note', tone: 'note', title: pair('القاعدة', 'The rule'), ar: 'المخطط لازم يمشي على الأرض خطوة خطوة، وكل خطوة لازم يكون لها مدخل ومخرج ومعيار. لو خطوة مش موجودة على الورق ومفيدة في الواقع، تحليل المخاطر هيسيبها.', en: 'The diagram must walk the floor step by step, and each step needs inputs, outputs and criteria. A real step missing on paper is a step the hazard analysis will skip.' },
        { t: 'flowchart', data: null }
      ] },
    { id: 'pl3', stage: 'p2', title: pair('3. تحليل المخاطر لكل خطوة', '3. Hazard analysis for every step'),
      blocks: [
        { t: 'table', caption: pair('تحليل المخاطر: الخطوة، الخطر، السبب، القرار، إجراء التحكم', 'Hazard analysis: step, hazard, cause, decision, control measure'),
          head: [pair('الخطوة', 'Step'), pair('الخطر', 'Hazard'), pair('السبب أو المصدر', 'Cause or source'), pair('مهم؟', 'Significant?'), pair('إجراء التحكم', 'Control measure')],
          rows: [
            [pair('استلام اللبن', 'Receiving milk'), pair('B: بكتيريا ممرضة موجودة أصلًا', 'B: pathogens already present'), pair('لبن من مزرعة بحالة صحية غير مؤكدة', 'Milk from a farm with unverified health status'), pair('نعم — الشدة عالية والاحتمال متوسط', 'Yes: high severity, medium likelihood'), pair('مورد معتمد + شروط استلام (حرارة، حموضة، مضادات حيوية) + PRP', 'Approved supplier + receiving criteria (temperature, acidity, antibiotics) + PRP')],
            [pair('تبريد وتخزين اللبن', 'Cooling and storage'), pair('B: نمو ميكروبي', 'B: microbial growth'), pair('تأخر التبريد بعد الحلب', 'Delayed cooling after milking'), pair('نعم', 'Yes'), pair('تبريد ≤4°م ومراقبة حرارة الصهريج وسجلها', 'Cooling to ≤4°C with tank temperature monitoring and records')],
            [pair('البسترة', 'Pasteurisation'), pair('B: بقاء ممرضات', 'B: survival of pathogens'), pair('حرارة أو زمن أقل من المطلوب', 'Temperature or holding time below target'), pair('نعم — الشدة كارثية', 'Yes: catastrophic severity'), pair('CCP-1: حرارة وزمن مسجلين + صمام رجوع', 'CCP-1: recorded temperature and time + flow diversion valve')],
            [pair('إضافة المنفحة والبادئ', 'Adding rennet and starter'), pair('B: تلوث أو عاثيات توقف التخمر', 'B: contamination or phage stalling the fermentation'), pair('بادئ ملوث أو بيئة غير نظيفة', 'Contaminated starter or unclean environment'), pair('نعم', 'Yes'), pair('سلالات معتمدة + نظافة المعدات + PRP', 'Approved strains + equipment hygiene + PRP')],
            [pair('التقطيع والتحريك', 'Cutting and stirring'), pair('B: تلوث من المعدات', 'B: contamination from equipment'), pair('سطح غير منظف أو ماء غسيل ملوث', 'Uncleaned surface or contaminated wash water'), pair('نعم', 'Yes'), pair('CIP موثق + مياه شرب مطابقة', 'Documented CIP + potable water')],
            [pair('الشد والتشكيل', 'Stretching and forming'), pair('P: أجسام غريبة', 'P: foreign bodies'), pair('أدوات مستهلكة أو ماء شد غير مفلتر', 'Worn tools or unfiltered stretching water'), pair('نعم', 'Yes'), pair('فحص الأدوات كل وردية + فلتر على ماء الشد + PRP', 'Per-shift tool check + filter on stretching water + PRP')],
            [pair('التمليح', 'Salting'), pair('C: شوائب في الملح', 'C: impurities in salt'), pair('ملح غير غذائي أو مورد غير معتمد', 'Non-food-grade salt or unapproved supplier'), pair('نعم', 'Yes'), pair('ملح غذائي بشهادة تحليل ومورد معتمد', 'Food-grade salt with certificate of analysis from an approved supplier')],
            [pair('التعبئة وكشف المعادن', 'Filling and metal detection'), pair('P: شظايا معدنية', 'P: metal fragments'), pair('تآكل أجزاء الماكينة', 'Wear of machine parts'), pair('نعم', 'Yes'), pair('CCP-2: كشف معادن + اختبار كل وردية', 'CCP-2: metal detection + per-shift challenge test')],
            [pair('التبريد والتوزيع', 'Cooling and distribution'), pair('B: نمو ليستيريا في التبريد', 'B: Listeria growth in chilled storage'), pair('كسر سلسلة التبريد', 'Cold chain break'), pair('نعم', 'Yes'), pair('مراقبة حرارة التخزين والعربات + برنامج مراقبة بيئية + PRP', 'Storage and vehicle temperature control + environmental monitoring programme + PRP')]
          ] },
        { t: 'note', tone: 'warn', title: pair('قرار مش جدولي', 'A decision, not a list'), ar: 'الخطر «مهم» لو الشدة عالية والاحتمال مش ضعيف، أو لو مفيش خطوة بعد كده بتشيله. عشان كده كل صف هنا اتكتب معاه السبب: مراجع الخطة بيسأل «ليه ده مهم؟» مش «هل ده موجود؟».', en: 'A hazard is significant when severity is high and likelihood is not negligible, or when no later step removes it. That is why every row carries the reason: an auditor asks why it is significant, not whether it is listed.' }
      ] },
    { id: 'pl4', stage: 'p3', title: pair('4. ورقة تحديد نقاط التحكم الحرجة', '4. CCP determination worksheet'),
      blocks: [
        { t: 'table', caption: pair('شجرة القرار مطبقة على كل خطوة', 'Decision tree applied step by step'),
          head: [pair('الخطوة', 'Step'), pair('الخطر', 'Hazard'), pair('س1: فيه إجراء تحكم؟', 'Q1: control measure?'), pair('س2: الخطوة بتشيل الخطر؟', 'Q2: does the step remove it?'), pair('س3: ممكن التجاوز؟', 'Q3: can it go out of limits?'), pair('س4: خطوة بعدها بتشيله؟', 'Q4: later step removes it?'), pair('النتيجة', 'Result')],
          rows: [
            [pair('استلام اللبن', 'Receiving'), pair('B', 'B'), pair('نعم', 'Yes'), pair('لأ', 'No'), pair('نعم', 'Yes'), pair('نعم — البسترة', 'Yes: pasteurisation'), pair(pair('مش CCP — PRP', 'Not a CCP: PRP').ar, pair('مش CCP — PRP', 'Not a CCP: PRP').en)],
            [pair('تبريد اللبن', 'Milk cooling'), pair('B', 'B'), pair('نعم', 'Yes'), pair('لأ — بيوقف النمو بس', 'No: only slows growth'), pair('نعم', 'Yes'), pair('نعم — البسترة', 'Yes: pasteurisation'), pair('مش CCP — PRP', 'Not a CCP: PRP')],
            [pair('البسترة', 'Pasteurisation'), pair('B', 'B'), pair('نعم', 'Yes'), pair('نعم', 'Yes'), pair('نعم', 'Yes'), pair('مش محتاج', 'Not needed'), pair('CCP-1', 'CCP-1')],
            [pair('الشد والتشكيل', 'Stretching'), pair('P', 'P'), pair('نعم', 'Yes'), pair('لأ', 'No'), pair('نعم', 'Yes'), pair('نعم — كشف المعادن', 'Yes: metal detection'), pair('مش CCP — PRP', 'Not a CCP: PRP')],
            [pair('التعبئة وكشف المعادن', 'Filling and metal detection'), pair('P', 'P'), pair('نعم', 'Yes'), pair('نعم', 'Yes'), pair('نعم', 'Yes'), pair('مفيش خطوة بعدها', 'No later step'), pair('CCP-2', 'CCP-2')],
            [pair('التبريد والتوزيع', 'Cooling and distribution'), pair('B', 'B'), pair('نعم', 'Yes'), pair('لأ — بيمنع النمو', 'No: prevents growth'), pair('نعم', 'Yes'), pair('لأ — آخر خطوة', 'No: last step'), pair('مش CCP — PRP + مراقبة بيئية', 'Not a CCP: PRP + environmental monitoring')]
          ] },
        { t: 'note', tone: 'note', title: pair('ليه التبريد مش CCP هنا', 'Why cooling is not a CCP here'), ar: 'التبريد بيمنع النمو مش بيقتل الميكروب، والخطر الأساسي (بقاء الممرضات) اتحكم فيه في البسترة. لو المنتج كان طري وطويل الصلاحية في التبريد، أو لو ثبت إن الليستيريا بتتلوث بعد البسترة، ساعتها التبريد أو نقطة بعد التعبئة بتبقى CCP. القرار بيتغير بتغير المنتج والعملية، مش ثابت.', en: 'Cooling prevents growth, it does not kill. The main hazard (pathogen survival) was controlled at pasteurisation. If the product were soft with a long chilled shelf life, or if Listeria contamination after pasteurisation were demonstrated, cooling or a post-filling point would become a CCP. The decision follows the product and process, it is not fixed.' }
      ] },
    { id: 'pl5', stage: 'p4', title: pair('5. خطة الهاسب المجمعة', '5. Consolidated HACCP plan'),
      blocks: [
        { t: 'table', caption: pair('ورقة خطة الهاسب: CCP، الحد الحرج، الرصد، التصحيح، السجل، التحقق', 'HACCP plan sheet: CCP, critical limit, monitoring, correction, record, verification'),
          head: [pair('CCP', 'CCP'), pair('الحد الحرج', 'Critical limit'), pair('الرصد: إيه / إزاي / كل قد إيه / مين', 'Monitoring: what / how / how often / who'), pair('الإجراء التصحيحي', 'Corrective action'), pair('السجل', 'Record'), pair('التحقق', 'Verification')],
          rows: [
            [pair('CCP-1 البسترة', 'CCP-1 Pasteurisation'), pair('72°م لمدة 15 ثانية (حد مثال، يُثبت بالتحقق)', '72°C for 15 s (example limit, confirmed by validation)'), pair('حرارة وزمن المخرج / مقياس مسجل + صمام رجوع / مستمر / مشغل البسترة', 'Outlet temperature and time / recording device + flow diversion / continuous / pasteurisation operator'), pair('رجوع تلقائي للمسار + حجز المنتج + إعادة بسترة أو رفض', 'Automatic diversion + product hold + re-pasteurise or reject'), pair('سجل CCP-1 لكل وردية', 'CCP-1 record per shift'), pair('مراجعة يومية للسجل + تحقق حراري سنوي + اختبار صمام ربع سنوي', 'Daily record review + annual heat validation + quarterly valve test')],
            [pair('CCP-2 كشف المعادن', 'CCP-2 Metal detection'), pair('حسب مواصفة الجهاز (مثال: حديد 1.5 مم، غير حديدي 2.0، ستانلس 2.5)', 'Per detector spec (example: Fe 1.5 mm, non-Fe 2.0, SS 2.5)'), pair('اختبار بقطع اختبار / بداية ونهاية كل وردية / مشغل التعبئة', 'Challenge with test pieces / start and end of each shift / packing operator'), pair('إيقاف الخط + إعادة فحص المنتج من آخر اختبار سليم + صيانة الجهاز', 'Stop the line + re-screen product since the last valid check + service the detector'), pair('سجل CCP-2', 'CCP-2 record'), pair('مراجعة أسبوعية + معايرة ربع سنوية + تحقق سنوي من الحساسية', 'Weekly review + quarterly calibration + annual sensitivity verification')]
          ] },
        { t: 'note', tone: 'note', title: pair('فرق مهم', 'An important difference'), ar: 'الحد الحرج رقم مش قابل للتفاوض وقت التشغيل. لو العملية محتاجة حرارة أعلى عشان الجودة، تعدّل العملية والتحقق، مش الحد. أي تعديل في الحد لازم تحقق جديد وموافقة موثقة.', en: 'A critical limit is not negotiable during operation. If the process needs a higher temperature for quality, you change the process and re-validate, not the limit. Any change to a limit needs fresh validation and documented approval.' }
      ] },
    { id: 'pl6', stage: 'p5', title: pair('6. حزمة سجلات دفعة MZ-2026-412', '6. Batch record pack MZ-2026-412'),
      blocks: [
        { t: 'table', caption: pair('بيانات الدفعة', 'Batch header'),
          head: [pair('البند', 'Item'), pair('القيمة', 'Value')],
          rows: [
            [pair('رقم الدفعة', 'Batch number'), pair('MZ-2026-412', 'MZ-2026-412')],
            [pair('التاريخ والوردية', 'Date and shift'), pair('2026-12-11، الوردية الليلية (22:00 – 06:00)', '2026-12-11, night shift (22:00 – 06:00)')],
            [pair('الكمية', 'Quantity'), pair('1,240 عبوة 2 كجم', '1,240 packs of 2 kg')],
            [pair('خط الإنتاج', 'Line'), pair('خط الموتزاريلا 1', 'Mozzarella line 1')],
            [pair('مسؤول الوردية', 'Shift lead'), pair('م. سامي عبد الرحمن', 'Eng. Sami Abdelrahman')]
          ] },
        { t: 'table', caption: pair('سجل رصد CCP-1 (مقتطف)', 'CCP-1 monitoring record (extract)'),
          head: [pair('الوقت', 'Time'), pair('الحرارة °م', 'Temperature °C'), pair('الزمن (ث)', 'Holding time (s)'), pair('النتيجة', 'Result'), pair('التوقيع', 'Signature')],
          rows: [
            [pair('23:10', '23:10'), pair('72.6', '72.6'), pair('16', '16'), pair('مطابق', 'Conforming'), pair('س.ع', 'S.A')],
            [pair('00:25', '00:25'), pair('72.4', '72.4'), pair('15', '15'), pair('مطابق', 'Conforming'), pair('س.ع', 'S.A')],
            [pair('01:40', '01:40'), pair('72.8', '72.8'), pair('17', '17'), pair('مطابق', 'Conforming'), pair('س.ع', 'S.A')],
            [pair('03:40', '03:40'), pair('68.5', '68.5'), pair('6', '6'), pair('انحراف', 'Deviation'), pair('س.ع', 'S.A')],
            [pair('03:55', '03:55'), pair('72.5', '72.5'), pair('15', '15'), pair('مطابق بعد الرجوع', 'Conforming after diversion'), pair('س.ع', 'S.A')]
          ] },
        { t: 'note', tone: 'warn', title: pair('سجل الانحراف', 'Deviation record'), ar: 'اللي حصل: عند 03:40 هبطت حرارة البسترة لـ68.5°م لمدة 6 ثواني، والصمام رجّع المنتج تلقائيًا لمسار الإعادة. الكمية المتأثرة: 42 عبوة اتعبّت قبل ما الرجوع يشتغل. الإجراء الفوري: حجز الـ42 عبوة في منطقة الحجز، ووقف الخط 15 دقيقة، وصيانة صمام البخار واستبدال الجوان. القرار على المنتج: إعادة بسترة الكمية المحجوزة ودفعها من أول الدفعة، بعد تحقق ميكروبي (TPC و coli و Listeria) طلع مطابق. التحقق: مراجعة سجل الصمام، واختبار حراري بعد الصيانة، وتسجيل الحادثة في تقرير التحقق الشهري. القرار النهائي: إفراج عن الدفعة كاملة بعد استكمال التحقق.', en: 'What happened: at 03:40 pasteurisation temperature dropped to 68.5°C for 6 seconds, and the flow diversion valve automatically returned the product to the reprocessing path. Affected quantity: 42 packs were filled before diversion took effect. Immediate action: hold the 42 packs in the hold area, stop the line for 15 minutes, service the steam valve and replace the seals. Product decision: re-pasteurise the held quantity and run it at the head of the batch, after microbiological verification (TPC, coliforms and Listeria) came back conforming. Verification: valve record review, heat test after servicing, and the event logged in the monthly verification report. Final decision: release the whole batch once verification was complete.' },
        { t: 'table', caption: pair('قرار الإفراج', 'Release decision'),
          head: [pair('البند', 'Item'), pair('النتيجة', 'Result'), pair('المسؤول', 'Owner'), pair('التاريخ', 'Date')],
          rows: [
            [pair('التحقق الميكروبي للكمية المعاد بسترتها', 'Micro verification of the re-pasteurised quantity'), pair('TPC < 10⁴، كوليفورم سالب، ليستيريا غير موجودة', 'TPC < 10⁴, coliforms negative, Listeria absent'), pair('معمل الجودة', 'Quality lab'), pair('2026-12-12', '2026-12-12')],
            [pair('قرار الإفراج', 'Release decision'), pair('إفراج مع تسجيل الانحراف', 'Release with the deviation recorded'), pair('مدير الجودة', 'Quality manager'), pair('2026-12-12', '2026-12-12')],
            [pair('إغلاق عدم المطابقة', 'Nonconformity closure'), pair('اتقفلت بعد التحقق من فعالية الصيانة', 'Closed after the servicing effectiveness was verified'), pair('مدير الجودة', 'Quality manager'), pair('2026-12-18', '2026-12-18')]
          ] }
      ] },
    { id: 'pl7', stage: 'p5', title: pair('7. جدول التحقق السنوي', '7. Annual verification schedule'),
      blocks: [
        { t: 'table', caption: pair('أنشطة التحقق: النشاط، المسؤول، التكرار، التاريخ القادم', 'Verification activities: activity, owner, frequency, next date'),
          head: [pair('النشاط', 'Activity'), pair('المسؤول', 'Owner'), pair('التكرار', 'Frequency'), pair('التاريخ القادم', 'Next date'), pair('السجل', 'Record')],
          rows: [
            [pair('مراجعة خطة الهاسب كاملة', 'Full HACCP plan review'), pair('فريق الهاسب', 'HACCP team'), pair('سنوي أو عند أي تغيير', 'Annually or on any change'), pair('2027-03-15', '2027-03-15'), pair('محضر مراجعة', 'Review minutes')],
            [pair('تحقق من الحد الحرج للبسترة (اختبار حراري)', 'Validation of the pasteurisation critical limit (heat test)'), pair('مهندس الإنتاج + الجودة', 'Production and quality engineers'), pair('سنوي', 'Annual'), pair('2027-01-20', '2027-01-20'), pair('تقرير تحقق حراري', 'Heat validation report')],
            [pair('معايرة أجهزة القياس الحرجة', 'Calibration of critical measuring devices'), pair('مسؤول المعايرة', 'Calibration officer'), pair('حسب خطة المعايرة (ربع سنوي للأجهزة الحرجة)', 'Per calibration plan (quarterly for critical devices)'), pair('2027-01-05', '2027-01-05'), pair('شهادة معايرة', 'Calibration certificate')],
            [pair('مراجعة سجلات CCP', 'CCP record review'), pair('مشرف الجودة', 'Quality supervisor'), pair('أسبوعي', 'Weekly'), pair('كل أسبوع', 'Every week'), pair('توقيع المراجعة', 'Review signature')],
            [pair('برنامج المراقبة البيئية لغرفة التعبئة', 'Environmental monitoring programme for the filling room'), pair('معمل الجودة', 'Quality lab'), pair('شهري', 'Monthly'), pair('2027-01-10', '2027-01-10'), pair('نتائج المسحات', 'Swab results')],
            [pair('اختبار سحب واستدعاء (Mock recall)', 'Mock recall test'), pair('مسؤول التتبع', 'Traceability officer'), pair('نصف سنوي', 'Twice a year'), pair('2027-02-01', '2027-02-01'), pair('تقرير السحب', 'Recall report')]
          ] },
        { t: 'note', tone: 'note', title: pair('التحقق مش تفتيش', 'Verification is not inspection'), ar: 'التحقق معناه تتأكد إن الخطة شغالة فعلًا: الحد صح، والرصد بيكشف التجاوز، والإجراء التصحيحي بيمنع التكرار. عشان كده كل بند هنا له سجل ومخرج مكتوب، مش علامة «تم».', en: 'Verification means proving the plan actually works: the limit is right, monitoring catches a deviation, and the corrective action prevents recurrence. That is why every item here has a record and a written output, not a tick that says done.' }
      ] }
];

function renderPlan() {
    var html = '<button type="button" class="hx-quiet hx-back" data-go="project">' + (state.lang === 'ar' ? 'رجوع للمشروع' : 'Back to the project') + '</button>';
    html += '<h2>' + svgEsc(PLAN.title[state.lang]) + '</h2><p class="goal">' + svgEsc(PLAN.intro[state.lang]) + '</p>';
    var stageName = function (id) {
        var st = C.project.stages.filter(function (x) { return x.id === id; })[0];
        return st ? t(st.title) : id;
    };
    PLAN.sections.forEach(function (sec) {
        var open = state.passed.indexOf(sec.stage) >= 0;
        html += '<div class="hx-plan-section"><div class="hx-plan-head"><h3>' + svgEsc(sec.title[state.lang]) + '</h3>' +
            '<span class="hx-status' + (open ? ' is-done' : ' is-locked') + '">' + (open ? svgEsc(PLAN.open[state.lang]) : svgEsc(PLAN.locked[state.lang])) + '</span></div>';
        if (open) {
            html += blocks(sec.blocks);
        } else {
            html += '<div class="hx-plan-locked"><p>' + svgEsc(PLAN.lockNote[state.lang]) + '<strong>' + svgEsc(stageName(sec.stage)) + '</strong></p><p class="hx-scrollhint">' + svgEsc(PLAN.lockedHint[state.lang]) + '</p></div>';
        }
        html += '</div>';
    });
    return html;
}


render();
})();
