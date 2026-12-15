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
if (window.EXTRA_LESSONS && window.EXTRA_LESSONS.length) {
    var drop = window.EXTRA_REMOVE || [];
    C.lessons = C.lessons.filter(function (l) { return drop.indexOf(l.id) < 0; }).concat(window.EXTRA_LESSONS);
}
if (window.EXTRA_QUIZ_DROP) {
    C.lessons.forEach(function (l) {
        var drop = (window.EXTRA_QUIZ_DROP || {})[l.id];
        if (drop && drop.length) { l.quiz = l.quiz.filter(function (q, i) { return drop.indexOf(i) < 0; }); }
    });
}
if (window.EXTRA_QUIZ) {
    C.lessons.forEach(function (l) {
        var extra = window.EXTRA_QUIZ[l.id];
        if (extra && extra.length) { l.quiz = (l.quiz || []).concat(extra); }
    });
}
if (window.EXTRA_MODULES && window.EXTRA_MODULES.length) {
    window.EXTRA_MODULES.forEach(function (m) {
        var afterId = m.after;
        delete m.after;
        var ids = C.modules.map(function (x) { return x.id; });
        var at = afterId ? ids.indexOf(afterId) : -1;
        if (at >= 0) { C.modules.splice(at + 1, 0, m); } else { C.modules.push(m); }
    });
}
if (window.EXTRA_TRACKS_REPLACE) {
    Object.keys(window.EXTRA_TRACKS_REPLACE).forEach(function (mid) {
        C.tracks = C.tracks.filter(function (tr) { return tr.module !== mid; }).concat(window.EXTRA_TRACKS_REPLACE[mid]);
    });
}
if (window.EXTRA_TRACKS_REPLACE) {
    var used = {};
    C.tracks.forEach(function (tr) { (tr.lessonIds || []).forEach(function (id) { used[id] = 1; }); });
    if (Object.keys(used).length) {
        C.lessons = C.lessons.filter(function (l) { return used[l.id]; });
    }
}
if (window.EXTRA_GLOSSARY && window.EXTRA_GLOSSARY.length) {
    C.glossary = C.glossary.concat(window.EXTRA_GLOSSARY);
}
/* Content QA pass: remove exact duplicate glossary entries, disambiguate
   validation vs shelf life, fix a mixed-language typo, and remove duplicate
   source records while filling the official Codex CXG 69-2008 link. */
(function () {
    var seenTerms = {};
    C.glossary = C.glossary.filter(function (g) {
        if (g.term && g.term.ar === 'صلاحية' && g.term.en === 'Validation') g.term.ar = 'التحقق من الصلاحية (Validation)';
        if (g.term && g.term.ar === 'صلاحية' && g.term.en === 'Shelf life') g.term.ar = 'مدة الصلاحية (Shelf life)';
        if (g.def && g.def.ar) g.def.ar = g.def.ar.replace('تتcontrol', 'تتضبط');
        var key = ((g.term && (g.term.en || g.term.ar)) || '').trim().toLowerCase();
        if (seenTerms[key]) return false;
        seenTerms[key] = 1;
        return true;
    });
    if (!C.sources.some(function (x) { return x.id === 'iso22000-amd1'; })) {
        C.sources.splice(3, 0, { id: 'iso22000-amd1', label: 'ISO 22000:2018/Amd 1:2024', title: { ar: 'تعديل التغيرات المناخية لنظام إدارة سلامة الغذاء', en: 'Climate action changes amendment for food safety management systems' }, citation: { ar: 'ISO 22000:2018/Amd 1:2024، منشور في فبراير 2024.', en: 'ISO 22000:2018/Amd 1:2024, published February 2024.' }, url: 'https://www.iso.org/standard/88410.html' });
    }
    var seenSources = {};
    C.sources = C.sources.filter(function (s) {
        if (s.id === 'cxg69' && !s.url) s.url = 'https://codex.fao.org/restapi/searchstandard/CXG_069e.pdf?lang=en&id=7245';
        var key = (s.url || s.label || '').trim().toLowerCase();
        if (s.url && seenSources[key] && /11/.test(s.label)) return false;
        seenSources[key] = 1;
        return true;
    });
})();
/* Lessons whose own form was never written point at the closest existing form,
   so every lesson still opens a usable document (no lesson is left without one). */
var FORM_FALLBACK = { f1: 'f-haccp', f3: 'f-hazard', s13: 'f-iso-context' };
C.lessons.forEach(function (l) {
    if (!l.formId && FORM_FALLBACK[l.id]) l.formId = FORM_FALLBACK[l.id];
});

/* Display order: modules in display order, then track order inside each module.
   The gate follows this order, not the position of a lesson in the merged array. */
var ORDER = (function () {
    var out = [];
    function push(id) { if (lessonIndex(id) >= 0 && out.indexOf(id) < 0) out.push(id); }
    C.modules.forEach(function (m) {
        C.tracks.filter(function (t) { return t.module === m.id; }).forEach(function (t) {
            (t.lessonIds || []).forEach(push);
        });
    });
    C.lessons.forEach(function (l) { push(l.id); });
    return out;
})();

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
    items: store.get('items', {}),
    passed: store.get('project.passed', []),
    openStage: null,
    result: null,
    optionOrders: {},
    installPrompt: null,
    preview: store.get('preview', false)
};
var UI = {
    ar: { summary: 'ملخصات', summaryHint: 'ملخص قابل للطباعة لكل موديول: أهم البنود والأرقام والحدود والمصطلحات.', printBtn: 'طباعة / حفظ PDF', summaryPoints: 'أهم النقاط', summaryLimits: 'أرقام وحدود لازم تفضل في دماغك', summaryTerms: 'مصطلحات الموديول', summaryNote: 'الأرقام المعلَّمة بـ«مثال» هي أمثلة توضيحية، مش حدود من المواصفة.', mastered: 'اتقنت', ofItems: 'من', remaining: 'متبقي', itemMastered: 'متقن', review: 'مراجعة', reviewEmpty: 'مفيش أسئلة مستحقة للمراجعة دلوقتي.', reviewHint: 'الأسئلة اللي غلطت فيها بترجع بعد 1 و3 و7 و21 يوم. لو جاوبت صح بتخرج من القائمة.', reviewDue: 'مستحق', brand: 'الجودة وسلامة الغذاء', tagline: 'من الأساس لمدير جودة', navLabel: 'التنقل', modules: 'الموديولات', forms: 'النماذج', project: 'المشروع', skills: 'المهارات', glossary: 'المصطلحات', sources: 'المراجع', lang: 'English',
        lessons: 'درس', questions: 'سؤال', formsN: 'نموذج', done: 'مكتمل', open: 'ابدأ الدرس', locked: 'مقفول', ready: 'متاح', soon: 'قريبًا',
        progress: 'أتممت', of: 'من', back: 'رجوع', backModules: 'رجوع للموديولات', startQuiz: 'ابدأ الاختبار', retake: 'أعد الاختبار',
        submit: 'صحّح إجاباتي', next: 'الدرس التالي', pass: 'عدّيت. الدرس اللي بعده اتفتح.', fail: 'فيه إجابة غلط. راجع الشرح وحاول تاني.',
        right: 'صح', wrong: 'غلط', why: 'ليه', ref: 'المرجع', factory: 'من أرض المصنع', openForm: 'افتح النموذج', formFor: 'النموذج المرتبط بالدرس',
        columns: 'أعمدة النموذج', example: 'مثال معبأ', notes: 'ملاحظات', copy: 'نزّل Excel (CSV)', print: 'طباعة', reset: 'صفّر التقدم', confirm: 'متأكد؟ اضغط تاني',
        saved: 'تقدمك محفوظ على جهازك.', rate: 'قيّم نفسك 1–5', gaps: 'الفجوات', noGaps: 'مفيش فجوات مسجلة.', gapHint: 'المهارات اللي قيّمتها 3 أو أقل.',
        approved: 'معتمد', addRow: 'إضافة صف', delRow: 'حذف', allGood: 'التسليم مكتمل. المرحلة اللي بعدها اتفتحت.',
        missing: 'التسليم لسه ناقص:', answerAll: 'جاوب على كل الأسئلة الأول.', note: 'تنبيه',
        allXlsx: 'نزّل الـ34 نموذج في ملف Excel واحد', allXlsxHint: 'ملف واحد، 34 ورقة + فهرس، عربي وإنجليزي، جاهز يتفتح في Excel.' },
    en: { summary: 'Summaries', summaryHint: 'A printable one-page summary per module: key points, numbers, limits and terms.', printBtn: 'Print / save as PDF', summaryPoints: 'Key points', summaryLimits: 'Numbers and limits to keep in mind', summaryTerms: 'Module terms', summaryNote: 'Numbers marked "example" are illustrative, not limits taken from a standard.', mastered: 'Mastered', ofItems: 'of', remaining: 'remaining', itemMastered: 'mastered', review: 'Review', reviewEmpty: 'No questions are due for review right now.', reviewHint: 'Questions you got wrong come back after 1, 3, 7 and 21 days. Answer correctly and they leave the list.', reviewDue: 'due', brand: 'Quality & Food Safety', tagline: 'From basics to quality manager', navLabel: 'Navigation', modules: 'Modules', forms: 'Forms', project: 'Project', skills: 'Skills', glossary: 'Glossary', sources: 'Sources', lang: 'العربية',
        lessons: 'lessons', questions: 'questions', formsN: 'forms', done: 'Done', open: 'Open', locked: 'Locked', ready: 'Available', soon: 'Coming',
        progress: 'Completed', of: 'of', back: 'Back', backModules: 'Back to modules', startQuiz: 'Start the quiz', retake: 'Retake',
        submit: 'Check my answers', next: 'Next lesson', pass: 'Passed. The next lesson is open.', fail: 'One answer is wrong. Re-read and try again.',
        right: 'Right', wrong: 'Wrong', why: 'Why', ref: 'Reference', factory: 'From the plant floor', openForm: 'Open the form', formFor: 'Form for this lesson',
        columns: 'Form columns', example: 'Filled example', notes: 'Notes', copy: 'Download Excel (CSV)', print: 'Print', reset: 'Reset progress', confirm: 'Sure? Tap again',
        saved: 'Your progress is saved on this device.', rate: 'Rate yourself 1-5', gaps: 'Gaps', noGaps: 'No gaps recorded.', gapHint: 'Skills you rated 3 or below.',
        approved: 'Approved', addRow: 'Add a row', delRow: 'Remove', allGood: 'Submission complete. The next stage is open.',
        missing: 'Not there yet:', answerAll: 'Answer every question first.', note: 'Note',
        allXlsx: 'Download all 34 forms as one Excel file', allXlsxHint: 'One workbook, 34 sheets plus an index, Arabic and English, ready to open in Excel.' }
};
function t(value) { return value ? (value[state.lang] || value.ar || '') : ''; }
function ui() { return UI[state.lang]; }
function esc(text) { return String(text == null ? '' : text).replace(/[&<>"]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]; }); }
function save() { store.set('progress', state.progress); }
function lessonIndex(id) { for (var i = 0; i < C.lessons.length; i++) if (C.lessons[i].id === id) return i; return -1; }
function isDone(id) { return state.progress.done.indexOf(id) >= 0; }
function itemsOf(id) { return state.items[id] || {}; }
function itemDone(id, qi) { return !!itemsOf(id)[qi]; }
function itemsMastered(id) {
    var lesson = C.lessons[lessonIndex(id)];
    if (!lesson) return 0;
    var n = 0;
    lesson.quiz.forEach(function (_, qi) { if (itemDone(id, qi)) n++; });
    return n;
}
function itemsAll(id) {
    var lesson = C.lessons[lessonIndex(id)];
    return !!lesson && lesson.quiz.every(function (_, qi) { return itemDone(id, qi); });
}
function markItem(id, qi, ok) {
    if (!state.items[id]) state.items[id] = {};
    if (ok) state.items[id][qi] = 1; else delete state.items[id][qi];
    store.set('items', state.items);
}
function displayIndex(id) { return ORDER.indexOf(id); }
function isUnlocked(id) {
    if (state.preview) return true;
    var i = displayIndex(id);
    return i <= 0 || isDone(ORDER[i - 1]);
}
function routeFor(view) {
    if (!view || view.name === 'home') return '#/modules';
    if (view.name === 'sum') return view.id ? '#/summary/' + encodeURIComponent(view.id) : '#/summary';
    if (view.name === 'exam') return '#/exam';
    return '#/' + view.name + (view.id ? '/' + encodeURIComponent(view.id) : '');
}
function viewFromRoute() {
    var raw = (window.location.hash || '').replace(/^#\/?/, '');
    if (!raw) return store.get('lastView', { name: 'home' });
    var parts = raw.split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    var name = parts[0], id = parts[1];
    if (name === 'modules' || name === 'home') return { name: 'home' };
    if (['review','forms','glossary','sources','skills','project','plan','exam'].indexOf(name) >= 0) return { name: name };
    if (name === 'summary') return id ? { name: 'sum', id: id } : { name: 'sum' };
    if (['module','lesson','quiz','form'].indexOf(name) >= 0 && id) return { name: name, id: id };
    return { name: 'home' };
}
function go(view, replaceRoute) {
    state.view = view;
    state.answers = {};
    state.checked = false;
    state.result = null;
    if (view.name === 'quiz') state.optionOrders = {};
    store.set('lastView', view);
    var route = routeFor(view);
    if (window.location.hash !== route) {
        if (replaceRoute && window.history && window.history.replaceState) window.history.replaceState(null, '', route);
        else window.location.hash = route;
    }
    window.scrollTo(0, 0);
    render();
}
window.addEventListener('hashchange', function () {
    var next = viewFromRoute();
    if (JSON.stringify(next) !== JSON.stringify(state.view)) go(next, true);
});
window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    state.installPrompt = event;
    if (state.view.name === 'home') render();
});
window.addEventListener('appinstalled', function () { state.installPrompt = null; render(); });
function nextLessonId() {
    for (var i = 0; i < ORDER.length; i++) if (!isDone(ORDER[i])) return ORDER[i];
    return ORDER[0];
}
function moduleMinutes(list) { return Math.max(10, list.length * 18); }
function openPracticeLabel() { return state.lang === 'ar' ? 'تدريب مفتوح' : 'Open practice'; }
function previewLabel() { return state.preview ? (state.lang === 'ar' ? 'إيقاف وضع المعاينة' : 'Turn preview off') : (state.lang === 'ar' ? 'وضع المعاينة للخبرة' : 'Preview mode for experienced engineers'); }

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
    var nextId = nextLessonId();
    var nextLesson = C.lessons[lessonIndex(nextId)];
    var totalMinutes = moduleMinutes(C.lessons);
    var html = '<section class="hx-hero"><div class="hx-hero-copy"><h2>' + (state.lang === 'ar' ? 'مسار عملي لمهندس الجودة وسلامة الغذاء' : 'A practical path for quality and food-safety engineers') + '</h2><p>' + (state.lang === 'ar' ? 'مجاني، بدون حساب، وتقدمك محفوظ على جهازك. مناسب للمبتدئ والمتوسط، مع معاينة مفتوحة للمهندس صاحب الخبرة.' : 'Free, no account, and your progress stays on your device. Built for beginners and intermediate engineers, with preview mode for experienced engineers.') + '</p><p class="caption">' + (state.lang === 'ar' ? 'الوقت التقديري للمسار كله: حوالي ' : 'Estimated time for the full path: about ') + Math.round(totalMinutes / 60) + (state.lang === 'ar' ? ' ساعة دراسة وتدريب.' : ' hours of study and practice.') + '</p></div><div class="hx-hero-actions"><button type="button" class="hx-primary" data-go="lesson:' + nextId + '">' + (doneCount ? (state.lang === 'ar' ? 'كمّل من حيث وقفت' : 'Continue where you left off') : (state.lang === 'ar' ? 'ابدأ الدرس الأول' : 'Start lesson 1')) + '</button><div class="caption">' + esc(t(nextLesson.title)) + '</div>' + (state.installPrompt ? '<button type="button" class="hx-quiet" data-action="install">' + (state.lang === 'ar' ? 'ثبّت التطبيق على جهازك' : 'Install the app') + '</button>' : '<div class="caption">' + (state.lang === 'ar' ? 'يعمل دون إنترنت بعد أول تحميل، ويمكن تثبيته من قائمة المتصفح.' : 'Works offline after first load and can be installed from the browser menu.') + '</div>') + '<button type="button" class="hx-quiet" data-action="preview">' + previewLabel() + '</button></div></section>';
    html += '<div class="hx-progress"><div class="hx-progress-line"><span class="hx-progress-fill" style="width:' + percent + '%"></span></div><div class="hx-progress-text">' + u.progress + ' ' + doneCount + ' ' + u.of + ' ' + C.lessons.length + ' ' + u.lessons + '</div></div>';
    html += '<div class="hx-searchbox"><label class="hx-field-label" for="hx-global-search">' + (state.lang === 'ar' ? 'ابحث في الدروس والنماذج' : 'Search lessons and forms') + '</label><input id="hx-global-search" class="hx-input" type="search" placeholder="' + (state.lang === 'ar' ? 'مثال: HACCP، معايرة، نموذج تدقيق...' : 'Example: HACCP, calibration, audit form...') + '" oninput="window.hxGlobalSearch(this)"><div id="hx-search-results" class="hx-list"></div></div>';
    html += '<h2>' + esc(t({ ar: 'قبل ما تبدأ', en: 'Before you start' })) + '</h2><ul class="bullets">' + C.howto.map(function (i) { return '<li>' + esc(t(i)) + '</li>'; }).join('') + '</ul>';
    html += '<h2>' + u.modules + '</h2><div class="hx-list">';
    C.modules.forEach(function (m, i) {
        var list = C.lessons.filter(function (l) { return l.module === m.id; });
        var done = list.filter(function (l) { return isDone(l.id); }).length;
        var ready = m.status === 'ready';
        var firstId = null;
        for (var k = 0; k < ORDER.length; k++) { var L = C.lessons[lessonIndex(ORDER[k])]; if (L && L.module === m.id) { firstId = ORDER[k]; break; } }
        var locked = ready && firstId ? !isUnlocked(firstId) : false;
        var prevId = locked ? ORDER[displayIndex(firstId) - 1] : null;
        var prevLesson = prevId ? C.lessons[lessonIndex(prevId)] : null;
        var questionCount = list.reduce(function (n, l) { return n + l.quiz.length; }, 0);
        var moduleMeta = list.length + ' ' + u.lessons + ' · ' + questionCount + ' ' + u.questions + ' · ' + (state.lang === 'ar' ? 'حوالي ' : 'about ') + moduleMinutes(list) + (state.lang === 'ar' ? ' دقيقة' : ' min');
        var metaText = !ready ? esc(t(m.summary).slice(0, 120)) + (t(m.summary).length > 120 ? '…' : '')
            : locked ? moduleMeta + ' · ' + (state.lang === 'ar' ? 'مقفول — خلّص درس «' : 'Locked - finish "') + esc(t(prevLesson.title)) + (state.lang === 'ar' ? '» الأول' : '" first') + '<br>' + esc(t(m.summary).slice(0, 140)) + (t(m.summary).length > 140 ? '…' : '')
            : moduleMeta + ' · ' + u.progress + ' ' + done;
        html += '<button type="button" class="hx-card' + (ready ? (locked ? ' is-locked' : '') : ' is-soon') + '" data-go="module:' + m.id + '">' +
            '<span class="hx-card-num">' + (i + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(m.title)) + '</span>' +
            '<span class="hx-card-meta">' + metaText + '</span></span>' +
            '<span class="hx-status' + (locked ? ' is-locked' : ready ? ' is-done' : '') + '">' + (locked ? u.locked : ready ? u.ready : u.soon) + '</span></button>';
    });
    html += '</div>';
    html += '<div class="hx-openpractice"><strong>' + openPracticeLabel() + '</strong><span>' + (state.lang === 'ar' ? 'الملخصات والمشروع والامتحان الشامل متاحة للتدريب من البداية، لكنها لا تفتح الدروس المقفولة.' : 'Summaries, the project and the comprehensive exam are open for practice from the start, but they do not unlock gated lessons.') + '</span></div>';
    html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="exam" data-scope="all">' + (state.lang === 'ar' ? 'امتحان شامل تدريبي (30 سؤال عشوائي)' : 'Comprehensive practice exam (30 random questions)') + '</button></div>';
    html += attemptsBlock();
    html += '<div class="hx-data-actions"><button type="button" class="hx-quiet" data-action="export-progress">' + (state.lang === 'ar' ? 'تصدير التقدم' : 'Export progress') + '</button><label class="hx-quiet hx-import-label">' + (state.lang === 'ar' ? 'استيراد التقدم' : 'Import progress') + '<input type="file" accept="application/json" hidden onchange="window.hxImportProgress(this)"></label><a class="hx-quiet" href="https://github.com/Mohamedgouda23/qa-food-safety/issues" target="_blank" rel="noreferrer">' + (state.lang === 'ar' ? 'أبلغ عن خطأ أو اقترح تحسينًا' : 'Report an error or suggest an improvement') + '</a></div>';
    html += '<div class="hx-reset"><button type="button" class="hx-quiet" data-action="reset">' + u.reset + '</button></div>';
    return html;
}
function renderModule(id) {
    var u = ui();
    var m = C.modules.filter(function (x) { return x.id === id; })[0];
    var html = '<button type="button" class="hx-quiet hx-back" data-go="home">' + u.backModules + '</button>';
    html += '<h2>' + esc(t(m.title)) + '</h2><p class="goal">' + esc(t(m.summary)) + '</p>';
    if (m.notice) html += '<div class="callout warning"><h4>' + u.note + '</h4><p>' + esc(t(m.notice)) + '</p></div>';
    var meta = (window.EXTRA_MODULE_META || {})[id];
    if (meta) {
        html += '<div class="hx-modmeta"><div><strong>' + (state.lang === 'ar' ? 'الإصدار المبني عليه: ' : 'Built on: ') + '</strong>' + esc(t(meta.v)) + '</div>' +
            '<div><strong>' + (state.lang === 'ar' ? 'آخر مراجعة للمحتوى: ' : 'Content last reviewed: ') + '</strong>' + esc(meta.r) + '</div>' +
            (meta.dep ? '<div class="hx-modmeta-dep"><strong>' + (state.lang === 'ar' ? 'ملغي: ' : 'Superseded: ') + '</strong>' + esc(t(meta.dep)) + '</div>' : '') + '</div>';
    }
    if (m.status !== 'ready') return html + '<p class="caption">' + esc(t({ ar: 'الموديول ده مش في النسخة الحالية.', en: 'This module is not in the current version.' })) + '</p>';
    C.tracks.filter(function (tr) { return tr.module === id; }).forEach(function (track) {
        html += '<h2>' + esc(t(track.title)) + '</h2><div class="hx-list">';
        track.lessonIds.forEach(function (lid) {
            var lesson = C.lessons[lessonIndex(lid)];
            var open = isUnlocked(lid);
            var finished = isDone(lid);
            html += '<button type="button" class="hx-card' + (open ? '' : ' is-locked') + '"' + (open ? ' data-go="lesson:' + lid + '"' : ' disabled') + '>' +
                '<span class="hx-card-num">' + (displayIndex(lid) + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(lesson.title)) + '</span>' +
                '<span class="hx-card-meta">' + (itemsMastered(lid) && !finished ? u.mastered + ' ' + itemsMastered(lid) + ' ' + u.ofItems + ' ' + lesson.quiz.length + ' ' + u.questions : lesson.quiz.length + ' ' + u.questions) + '</span></span>' +
                '<span class="hx-status' + (finished ? ' is-done' : open ? '' : ' is-locked') + '">' + (finished ? u.done : open ? openPracticeLabel() : u.locked) + '</span></button>';
        });
        html += '</div>';
    });
    html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="exam" data-scope="' + esc(id) + '">' + (state.lang === 'ar' ? 'امتحان الموديول (15 سؤال عشوائي)' : 'Module exam (15 random questions)') + '</button></div>';
    return html;
}


var REF_DICT = {
  "وتخطيط المكان": "and layout",
  "تخطيط المكان": "layout",
  "معلومات المنتج": "product information",
  "لتحليل المخاطر": "for hazard analysis",
  "ومكافحة الحشرات": "and pest control",
  "هيئة سلامة الغذاء": "NFSA",
  "قرار وزاري": "Ministerial Decree",
  "المواد المشتراة": "purchased materials",
  "إعادة التشغيل": "start-up",
  "سلامة الغذاء": "food safety",
  "الدفاع الغذائي": "food defense",
  "الغش الغذائي": "food fraud",
  "المواد الغذائية": "food materials",
  "المواد المضافة": "additives",
  "المعايير المصرية": "Egyptian standards",
  "المواصفة المصرية": "Egyptian standard",
  "المواصفة القياسية": "standard",
  "قانون الغذاء": "food law",
  "نظام إدارة": "management system",
  "سلسلة التداول": "supply chain",
  "علامة حلال": "halal mark",
  "شهادة حلال": "halal certificate",
  "جهات منح شهادات": "certification bodies",
  "منح شهادات": "certification",
  "خطة الهدر": "waste plan",
  "مكافحة الحشرات": "pest control",
  "المواد الميكروبيولوجية": "microbiological criteria",
  "المعايير الميكروبيولوجية": "microbiological criteria",
  "الأدوات الإحصائية": "statistical tools",
  "قواعد الإنتاجية": "productivity rules",
  "التحسين المستمر": "continual improvement",
  "تحليل المخاطر": "hazard analysis",
  "تقييم الكفاءة": "proficiency testing",
  "شكل المبنى": "building layout",
  "أنواع الجبن": "cheese types",
  "قرار": "Decree",
  "بند": "clause",
  "القسم": "section",
  "البند": "clause",
  "الفصل": "chapter",
  "مادة": "Article",
  "إلى": "to",
  "ملحق": "annex",
  "الغذاء": "food",
  "نظام": "system",
  "قانون": "law",
  "المواد": "materials",
  "سلامة": "safety",
  "الترخيص": "licensing",
  "المشتراة": "purchased",
  "الغذائي": "food",
  "جبن": "cheese",
  "الموتزاريلا": "mozzarella",
  "العامة": "general",
  "الحلال": "halal",
  "للمقارنة": "for comparison",
  "المرافق": "utilities",
  "المعدات": "equipment",
  "النظافة": "hygiene",
  "المعايير": "standards",
  "أبريل": "April",
  "الدفاع": "defense",
  "الدرجات": "grades",
  "هيئة": "authority",
  "منهج": "methodology",
  "المكان": "premises",
  "الحشرات": "pests",
  "صحة": "health",
  "إعادة": "re-",
  "التشغيل": "operation",
  "المنتج": "product",
  "إجراءات": "procedures",
  "وملحق": "and annex",
  "المواصفة": "specification",
  "الجزء": "part",
  "التحسين": "improvement",
  "الغش": "fraud",
  "ضبط": "control",
  "الإدارة": "management",
  "التصنيف": "classification",
  "العمل": "work",
  "الأدوات": "tools",
  "الإحصائية": "statistical",
  "وثيقة": "document",
  "الانتقال": "transition",
  "البندان": "clauses",
  "المبنى": "building",
  "وتخطيط": "and layout",
  "الصرف": "drainage",
  "منع": "prevention",
  "التلوث": "contamination",
  "المتصالب": "cross-",
  "والتطهير": "and disinfection",
  "العاملين": "personnel",
  "والتخزين": "and storage",
  "شكل": "layout",
  "الميكروبيولوجية": "microbiological",
  "الملحق": "annex",
  "من": "of",
  "الاشتراطات": "requirements",
  "للمنتجات": "for products",
  "الغذائية": "food",
  "حلال": "halal",
  "خرائط": "maps",
  "التحكم": "control",
  "الرسمية": "official",
  "ومنع": "and prevention",
  "تنقيح": "revision",
  "معايير": "criteria",
  "الموقع": "site",
  "العملية": "process",
  "قواعد": "rules",
  "والدرجات": "and grades",
  "ومتطلبات": "and requirements",
  "العمليات": "operations",
  "التشغيلية": "operational",
  "المشتريات": "purchasing",
  "والتغليف": "and packaging",
  "ما": "what",
  "بعد": "after",
  "المراجعة": "review",
  "وخطة": "and plan",
  "اشتراطات": "requirements",
  "الجبن": "cheese",
  "أنواع": "types",
  "الهدر": "waste",
  "الثمانية": "eight",
  "جهات": "bodies",
  "منح": "certification",
  "شهادات": "certificates",
  "شهادة": "certificate",
  "للمستوى": "for level",
  "والمخلفات": "and waste",
  "ومكافحة": "and pest control",
  "معلومات": "information",
  "والدفاع": "and defense",
  "وجدول": "and table",
  "متطلبات": "requirements",
  "إضافية": "additional",
  "النطاق": "scope",
  "أغسطس": "August",
  "وزاري": "ministerial",
  "المادة": "Article",
  "ترخيص": "licence",
  "المستمر": "continual",
  "المخاطر": "hazards",
  "النسخة": "version",
  "بيان": "statement",
  "والقسم": "and section",
  "إدارة": "management",
  "الحالات": "cases",
  "والاشتراطات": "and requirements",
  "التفتيش": "inspection",
  "والرقابة": "and surveillance",
  "المطبوخ": "processed",
  "تعليق": "suspension",
  "الرقابة": "surveillance",
  "على": "on",
  "التداول": "handling",
  "خطة": "plan",
  "المصرية": "Egyptian",
  "المعتمدة": "approved",
  "صدر": "issued",
  "سبتمبر": "September",
  "جدول": "table",
  "الصحي": "hygienic",
  "مكافحة": "pest control",
  "والغش": "and fraud",
  "سحب": "withdrawal",
  "للأجبان": "for cheeses",
  "الربط": "linkage",
  "مع": "with",
  "هاسب": "HACCP",
  "الكوديكس": "Codex",
  "مايو": "May",
  "سلسلة": "chain",
  "تحديث": "update",
  "إجباري": "mandatory",
  "يناير": "January",
  "تداول": "handling",
  "الأجبان": "cheeses",
  "تقييم": "assessment",
  "الكفاءة": "proficiency",
  "آخر": "last",
  "ساري": "in force",
  "لتحليل": "for testing",
  "التقليدي": "traditional",
  "مبادئ": "principles",
  "المبادئ": "principles",
  "التحقق": "verification",
  "إرشادات": "guidelines",
  "تدقيق": "audit",
  "أنظمة": "systems",
  "والإجراءات": "and procedures",
  "التصحيحية": "corrective",
  "وملاحق": "and annexes",
  "مسارات": "routes",
  "والفصل": "and separation",
  "الموارد": "resources",
  "الجريدة": "Gazette",
  "مارس": "March",
  "السحب": "withdrawal",
  "والاستدعاء": "and recall",
  "في": "in",
  "مرجع": "reference",
  "منهجي": "methodological",
  "مفاهيم": "concepts",
  "أساسية": "basic",
  "والتقنيات": "and techniques",
  "المصطلحات": "terms",
  "المنظم": "regulatory",
  "علامة": "mark",
  "دليل": "guide",
  "الامتحان": "exam",
  "المرجعية": "reference",
  "الأقسام": "sections",
  "تخطيط": "layout",
  "والتصنيف": "and classification",
  "والصيانة": "and maintenance",
  "نطاق": "scope",
  "الصيانة": "maintenance",
  "التخزين": "storage",
  "معايرة": "calibration",
  "البنود": "clauses",
  "التطوير": "development",
  "سياسة": "policy",
  "التطبيق": "application",
  "مناطق": "areas",
  "الخطر": "hazard",
  "الإنتاجية": "productivity",
  "القياسات": "measurements",
  "والتحليل": "and analysis",
  "والتحسين": "and improvement",
  "وقرار": "and decree",
  "بنود": "clauses"
};
var REF_KEYS = null;
function refText(r) {
    if (state.lang !== 'en') return r;
    var s = String(r).replace(/\u060C/g, ',').replace(/\u061B/g, ';');
    if (!REF_KEYS) { REF_KEYS = Object.keys(REF_DICT).sort(function (a, b) { return b.length - a.length; }); }
    for (var i = 0; i < REF_KEYS.length; i++) { s = s.split(REF_KEYS[i]).join(REF_DICT[REF_KEYS[i]]); }
    s = s.replace(/(^|[\s(])[\u0648](?=[0-9A-Za-z\u0600-\u06FF])/g, '$1and ');
    s = s.replace(/(^|\s)[\u0648](\s|$)/g, '$1and$2');
    return s.replace(/\s{2,}/g, ' ').replace(/\s+([,;.)])/g, '$1').replace(/\(\s+/g, '(').trim();
}
function renderLocked(id) {
    var u = ui();
    var lesson = C.lessons[lessonIndex(id)];
    var prev = ORDER[displayIndex(id) - 1];
    var prevLesson = prev ? C.lessons[lessonIndex(prev)] : null;
    var html = '<button type="button" class="hx-quiet hx-back" data-go="module:' + lesson.module + '">' + u.backModules + '</button>';
    html += '<h2>' + esc(t(lesson.title)) + '</h2>';
    html += '<div class="callout note"><h4>' + u.locked + '</h4><p>' + (state.lang === 'ar' ? 'الدرس ده مقفول لحد ما تخلص الدرس اللي قبله وتعدي اختباره.' : 'This lesson is locked until you finish the previous lesson and pass its quiz.') + (prevLesson ? (state.lang === 'ar' ? ' الدرس المطلوب: «' : ' Required lesson: "') + esc(t(prevLesson.title)) + (state.lang === 'ar' ? '».' : '".') : '') + '</p></div>';
    if (prev) html += '<div class="hx-cta"><button type="button" class="hx-primary" data-go="lesson:' + prev + '">' + (state.lang === 'ar' ? 'افتح الدرس المطلوب' : 'Open the required lesson') + '</button></div>';
    return html;
}
function renderLesson(id) {
    if (!isUnlocked(id)) return renderLocked(id);
    var u = ui();
    var lesson = C.lessons[lessonIndex(id)];
    var form = C.forms.filter(function (f) { return f.id === lesson.formId; })[0];
    var html = '<button type="button" class="hx-quiet hx-back" data-go="module:' + lesson.module + '">' + u.backModules + '</button>';
    html += '<h2>' + esc(t(lesson.title)) + '</h2><p class="goal">' + esc(t(lesson.goal)) + '</p>';
    html += '<div class="hx-refs">' + lesson.refs.map(function (r) { return '<span class="hx-ref">' + esc(refText(r)) + '</span>'; }).join('') + '</div>';
    html += blocks(lesson.blocks);
    if (typeof EXTRA !== 'undefined' && EXTRA[id]) html += blocks(EXTRA[id]);
    var factoryText = (window.EXTRA_FACTORY && window.EXTRA_FACTORY[id]) || lesson.factory;
    html += '<div class="callout note"><h4>' + u.factory + '</h4><p>' + esc(t(factoryText)) + '</p></div>';
    if (form) html += '<div class="hx-formlink"><div class="hx-formlink-text">' + u.formFor + '</div><button type="button" class="hx-primary" data-go="form:' + form.id + '">' + u.openForm + ': ' + esc(t(form.title)) + '</button></div>';
    html += '<p class="caption hx-itemprog">' + u.mastered + ' ' + itemsMastered(id) + ' ' + u.ofItems + ' ' + lesson.quiz.length + ' ' + u.questions + '</p>';
    html += '<div class="hx-cta"><button type="button" class="hx-primary" data-go="quiz:' + id + '">' + (isDone(id) ? u.retake : u.startQuiz) + '</button></div>';
    return html;
}
function renderQuiz(id) {
    if (!isUnlocked(id)) return renderLocked(id);
    var u = ui();
    var lesson = C.lessons[lessonIndex(id)];
    var answered = lesson.quiz.every(function (_, i) { return state.answers[i] !== undefined; });
    var allRight = lesson.quiz.every(function (q, i) { return state.answers[i] === q.a; });
    var html = '<button type="button" class="hx-quiet hx-back" data-go="lesson:' + id + '">' + u.back + '</button>';
    html += '<h2>' + (state.lang === 'ar' ? 'اختبار: ' : 'Quiz: ') + esc(t(lesson.title)) + '</h2><div class="hx-quiz">';
    lesson.quiz.forEach(function (q, qi) {
        var picked = state.answers[qi];
        var already = itemDone(id, qi);
        html += '<div class="hx-q"><div class="hx-q-text">' + (qi + 1) + '. ' + esc(t(q.q)) + (already ? '<span class="hx-itemchip">' + u.itemMastered + '</span>' : '') + '</div><div class="hx-opts">';
        if (!state.optionOrders[qi]) state.optionOrders[qi] = shuffle(q.opts.map(function (_, i) { return i; }));
        state.optionOrders[qi].forEach(function (oi) {
            var opt = q.opts[oi];
            var cls = '';
            if (!state.checked) cls = picked === oi ? ' is-picked' : '';
            else cls = oi === q.a ? ' is-right' : (picked === oi ? ' is-wrong' : '');
            html += '<button type="button" class="hx-opt' + cls + '" data-pick="' + qi + ':' + oi + '"' + (state.checked ? ' disabled' : '') + ' aria-pressed="' + (picked === oi ? 'true' : 'false') + '"><span class="hx-opt-mark"></span><span>' + esc(t(opt)) + '</span></button>';
        });
        html += '</div>';
        if (state.checked) html += '<div class="hx-feedback ' + (picked === q.a ? 'is-right' : 'is-wrong') + '"><div class="hx-feedback-head">' + (picked === q.a ? u.right : u.wrong) + '</div><div>' + u.why + ': ' + esc(t(q.why)) + '</div><div class="hx-feedback-ref">' + u.ref + ': ' + esc(refText(q.ref)) + '</div></div>';
        html += '</div>';
    });
    html += '</div>';
    if (!state.checked) {
        html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="check"' + (answered ? '' : ' disabled') + '>' + u.submit + '</button>' + (answered ? '' : '<span class="hx-hint">' + u.answerAll + '</span>') + '</div>';
    } else {
        var left = lesson.quiz.length - itemsMastered(id);
        html += '<div class="hx-cta"><div class="hx-result ' + (allRight ? 'is-right' : 'is-wrong') + '">' + (allRight ? u.pass : u.fail) + '</div>';
        html += '<p class="caption hx-itemprog">' + u.mastered + ' ' + itemsMastered(id) + ' ' + u.ofItems + ' ' + lesson.quiz.length + ' ' + u.questions + (left ? ' · ' + u.remaining + ' ' + left : '') + '</p>';
        if (itemsAll(id) && displayIndex(id) + 1 < ORDER.length) html += '<button type="button" class="hx-primary" data-go="lesson:' + ORDER[displayIndex(id) + 1] + '">' + u.next + '</button>';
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
    html += '<h2>' + esc(t(form.title)) + '</h2><p>' + esc(t(form.purpose)) + '</p><div class="caption">' + u.ref + ': ' + esc(refText(form.ref)) + '</div>';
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
        html += '<button type="button" class="hx-card" data-go="form:' + f.id + '"><span class="hx-card-num">' + (i + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(f.title)) + '</span><span class="hx-card-meta">' + esc(refText(f.ref)) + '</span></span><span class="hx-status">' + u.openForm + '</span></button>';
    });
    return html + '</div>';
}
window.hxFilterTerms = function (el) {
    var q = (el.value || '').trim().toLowerCase();
    var items = document.querySelectorAll('.hx-term');
    for (var i = 0; i < items.length; i++) {
        var hay = (items[i].getAttribute('data-s') || '').toLowerCase();
        items[i].style.display = (!q || hay.indexOf(q) >= 0) ? '' : 'none';
    }
};
function renderGlossary() {
    var u = ui();
    var ph = state.lang === 'ar' ? 'ابحث في المصطلحات...' : 'Search the glossary...';
    var count = state.lang === 'ar' ? 'مصطلح' : 'terms';
    return '<h2>' + u.glossary + '</h2><p class="caption">' + C.glossary.length + ' ' + count + '</p>' +
        '<input class="hx-input hx-gsearch" type="search" placeholder="' + ph + '" oninput="window.hxFilterTerms(this)" aria-label="' + ph + '">' +
        '<div class="hx-terms">' + C.glossary.map(function (g) {
        var hay = [t(g.term), t(g.def), g.src].join(' ');
        var otherLang = state.lang === 'ar' ? g.term.en : g.term.ar;
        if (otherLang && t(g.term).toLowerCase().indexOf(String(otherLang).toLowerCase()) >= 0) otherLang = '';
        return '<div class="hx-term" data-s="' + esc(hay + ' ' + otherLang) + '"><div class="hx-term-name">' + esc(t(g.term)) + (otherLang ? ' <span class="hx-term-alt">(' + esc(otherLang) + ')</span>' : '') + '</div><div class="hx-term-def">' + esc(t(g.def)) + '</div><div class="hx-term-src">' + esc(g.src) + '</div></div>';
    }).join('') + '</div>';
}
function renderSources() {
    var u = ui();
    return '<h2>' + u.sources + '</h2><div class="hx-terms">' + C.sources.map(function (s) {
        return '<div class="hx-term hx-source"><div class="hx-term-name">' + esc(s.label) + '</div><div class="hx-term-def">' + esc(t(s.title)) + '</div><div class="hx-term-src">' + esc(t(s.citation)) + '</div>' + (s.url ? '<a class="hx-srclink" href="' + esc(s.url) + '" target="_blank" rel="noreferrer">' + (state.lang === 'ar' ? 'افتح المصدر الرسمي' : 'Open the official source') + '</a>' : '') + '</div>';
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
    var planReady = !!(PLAN && PLAN.sections && PLAN.sections.length);
    var openCount = planReady ? PLAN.sections.filter(function (sec) { return state.passed.indexOf(sec.stage) >= 0; }).length : 0;
    if (planReady) html += '<button type="button" class="hx-card hx-plancard" data-go="plan"><span class="hx-card-num">' + openCount + '/' + PLAN.sections.length + '</span><span class="hx-card-body"><span class="hx-card-title">' + svgEsc(PLAN.title[state.lang]) + '</span><span class="hx-card-meta">' + svgEsc(PLAN.cardMeta[state.lang]) + '</span></span><span class="hx-status' + (openCount === PLAN.sections.length ? ' is-done' : '') + '">' + (openCount ? svgEsc(PLAN.open[state.lang]) : svgEsc(PLAN.locked[state.lang])) + '</span></button>';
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
    var dueCount = reviewDue().length;
    var nav = [['home', u.modules], ['review', u.review + (dueCount ? ' (' + dueCount + ')' : '')], ['summary', u.summary], ['forms', u.forms], ['project', u.project], ['skills', u.skills], ['glossary', u.glossary], ['sources', u.sources]];
    var v = state.view;
    var active = (v.name === 'home' || v.name === 'module' || v.name === 'lesson' || v.name === 'quiz') ? 'home' : (v.name === 'form' ? 'forms' : (v.name === 'sum' ? 'summary' : v.name));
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
    if (v.name === 'exam') body = renderExam();
    if (v.name === 'sum') body = v.id ? renderSummary(v.id) : renderSummaryIndex();
    if (v.name === 'review') body = renderReview();
    document.getElementById('main').innerHTML = body;
    document.getElementById('foot').textContent = (state.lang === 'ar' ? 'النسخة 1.1، محدثة 15 ديسمبر 2026. المحتوى مبني على CXC 1-1969 تنقيح 2022 و ISO 22000:2018 و ISO 9001:2026 وقرارات هيئة سلامة الغذاء. ' : 'Version 1.1, updated 15 December 2026. Content follows CXC 1-1969 (2022), ISO 22000:2018, ISO 9001:2026 and NFSA decrees. ') + u.saved;
}
document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-go],[data-action],[data-pick],[data-rpick],[data-rate],[data-stage],[data-addrow],[data-delrow]');
    if (!el) return;
    var goAttr = el.getAttribute('data-go');
    if (goAttr) {
        if (goAttr === 'summary') return go({ name: 'sum' });
        if (goAttr === 'home' || goAttr === 'review' || goAttr === 'forms' || goAttr === 'glossary' || goAttr === 'sources' || goAttr === 'skills' || goAttr === 'project' || goAttr === 'plan') return go({ name: goAttr });
        var parts = goAttr.split(':');
        if (parts[0] === 'module') return go({ name: 'module', id: parts[1] });
        if (parts[0] === 'lesson') return go({ name: 'lesson', id: parts[1] });
        if (parts[0] === 'quiz') return go({ name: 'quiz', id: parts[1] });
        if (parts[0] === 'form') return go({ name: 'form', id: parts[1] });
        if (parts[0] === 'summary') return go({ name: 'sum', id: parts[1] });
    }
    var action = el.getAttribute('data-action');
    if (action === 'exam') { return startExam(el.getAttribute('data-scope')); }
    if (action === 'exam-submit') { return submitExam(); }
    var pick = el.getAttribute('data-pick');
    if (pick) {
        var p = pick.split(':');
        if (state.view.name === 'exam') { state.exam.answers[Number(p[0])] = Number(p[1]); saveExam(); return render(); }
        state.answers[Number(p[0])] = Number(p[1]);
        return render();
    }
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
    if (action === 'install') {
        if (state.installPrompt) { state.installPrompt.prompt(); state.installPrompt.userChoice.then(function () { state.installPrompt = null; render(); }); }
        return;
    }
    if (action === 'preview') { state.preview = !state.preview; store.set('preview', state.preview); return render(); }
    if (action === 'export-progress') {
        var payload = { app: 'qa-food-safety', version: 1, exportedAt: new Date().toISOString(), progress: state.progress, items: state.items, skills: state.ratings, passed: state.passed, review: reviewLoad(), attempts: store.get('attempts', []) };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var link = document.createElement('a');
        link.href = URL.createObjectURL(blob); link.download = 'qa-food-safety-progress.json';
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        setTimeout(function () { URL.revokeObjectURL(link.href); }, 2000);
        return;
    }
    if (action === 'reset') {
        if (el.dataset.confirm) { state.progress = { done: [] }; state.passed = []; save(); store.set('project.passed', []); delete el.dataset.confirm; render(); }
        else { el.dataset.confirm = '1'; el.textContent = ui().confirm; }
        return;
    }
    if (action === 'print') { window.print(); return; }
    if (action === 'check') {
        var lesson = C.lessons[lessonIndex(state.view.id)];
        state.checked = true;
        lesson.quiz.forEach(function (q, i) {
            if (state.answers[i] === undefined) return;
            markItem(lesson.id, i, state.answers[i] === q.a);
            if (state.answers[i] !== q.a) { reviewAdd(lesson.id, i); }
        });
        if (itemsAll(lesson.id) && !isDone(lesson.id)) { state.progress.done.push(lesson.id); save(); }
        return render();
    }
    var rpick = el.getAttribute('data-rpick');
    if (rpick) {
        var rp = rpick.split(':');
        var rItem = reviewDue()[Number(rp[0])];
        if (rItem) {
            var rLesson = C.lessons[lessonIndex(rItem.lid)];
            var rQ = rLesson && rLesson.quiz[rItem.qi];
            if (rQ) { reviewAnswer(rItem.lid, rItem.qi, Number(rp[1]) === rQ.a); }
        }
        return render();
    }
    if (action === 'retry') { state.answers = {}; state.checked = false; state.optionOrders = {}; return render(); }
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

var PLAN = window.PLAN_DATA;

function renderPlan() {
    var html = '<button type="button" class="hx-quiet hx-back" data-go="project">' + (state.lang === 'ar' ? 'رجوع للمشروع' : 'Back to the project') + '</button>';
    html += '<div class="hx-sim"><strong>' + (state.lang === 'ar' ? 'محاكاة تدريبية' : 'Training simulation') + '</strong> — ' + (state.lang === 'ar' ? 'بيانات وأسماء افتراضية، مش سجل مصنع حقيقي ولا إجراء معتمد.' : 'fictional data and names, not a real plant record and not an approved procedure.') + '</div>';
    if (!(PLAN && PLAN.sections)) return html + '<div class="hx-error"><div class="hx-error-title">' + (state.lang === 'ar' ? 'الخطة مش متاحة' : 'Plan not available') + '</div>' + (state.lang === 'ar' ? 'ملف الخطة مش متحمّل. اعمل تحديث للصفحة.' : 'The plan file did not load. Refresh the page.') + '</div>';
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


/* ============================================================
   Exams: module exam + comprehensive final exam, with attempts log
   ============================================================ */
function examPool(scope) {
    var pool = [];
    C.lessons.forEach(function (l) {
        if (scope !== 'all' && l.module !== scope) return;
        (l.quiz || []).forEach(function (q, qi) {
            pool.push({ lid: l.id, qi: qi, q: q });
        });
    });
    return pool;
}
function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
}
function saveExam() {
    if (!state.exam) return;
    store.set('exam', { scope: state.exam.scope, answers: state.exam.answers, result: state.exam.result,
        items: state.exam.items.map(function (it) { return { lid: it.lid, qi: it.qi, order: it.order, answer: it.answer }; }) });
}
function loadExam() {
    var saved = store.get('exam', null);
    if (!saved || !saved.items || !saved.items.length) return;
    var items = [];
    for (var i = 0; i < saved.items.length; i++) {
        var it = saved.items[i], lesson = C.lessons[lessonIndex(it.lid)];
        if (!lesson || !lesson.quiz[it.qi]) return;
        items.push({ lid: it.lid, qi: it.qi, q: lesson.quiz[it.qi], order: it.order, answer: it.answer });
    }
    state.exam = { scope: saved.scope, items: items, answers: saved.answers || {}, result: saved.result || null };
}
function startExam(scope) {
    var pool = examPool(scope);
    var n = scope === 'all' ? Math.min(30, pool.length) : Math.min(15, pool.length);
    var picked = shuffle(pool).slice(0, n).map(function (item) {
        var order = shuffle(item.q.opts.map(function (_, i) { return i; }));
        return { lid: item.lid, qi: item.qi, q: item.q, order: order, answer: order.indexOf(item.q.a) };
    });
    state.exam = { scope: scope, items: picked, answers: {}, result: null };
    saveExam();
    go({ name: 'exam' });
}
function examScore() {
    var e = state.exam, right = 0;
    e.items.forEach(function (it, i) { if (e.answers[i] === it.answer) right++; });
    return { right: right, total: e.items.length };
}
function submitExam() {
    var e = state.exam;
    var sc = examScore();
    e.items.forEach(function (it, i) { if (e.answers[i] !== it.answer) { reviewAdd(it.lid, it.qi); } });
    e.result = sc;
    var log = store.get('attempts', []);
    log.unshift({ ts: new Date().toISOString(), scope: e.scope, right: sc.right, total: sc.total });
    store.set('attempts', log.slice(0, 50));
    saveExam();
    render();
}
function renderExam() {
    var e = state.exam;
    var ar = state.lang === 'ar';
    if (!e) return '<h2>' + (ar ? 'امتحان شامل تدريبي' : 'Comprehensive practice exam') + '</h2><p class="caption">' + (ar ? 'ابدأ محاولة جديدة من 30 سؤال عشوائي.' : 'Start a new attempt with 30 random questions.') + '</p><div class="hx-cta"><button type="button" class="hx-primary" data-action="exam" data-scope="all">' + (ar ? 'ابدأ الامتحان' : 'Start the exam') + '</button> <button type="button" class="hx-quiet" data-go="home">' + (ar ? 'رجوع للموديولات' : 'Back to modules') + '</button></div>';
    var scopeName = e.scope === 'all' ? (ar ? 'امتحان شامل على كل التطبيق' : 'Comprehensive exam across the app')
        : (ar ? 'امتحان موديول: ' : 'Module exam: ') + esc(t((C.modules.filter(function (m) { return m.id === e.scope; })[0] || {}).title));
    var answeredCount = e.items.filter(function (_, i) { return e.answers[i] !== undefined; }).length;
    var answered = answeredCount === e.items.length;
    var html = '<h2>' + scopeName + '</h2><div class="hx-exam-progress"><span>' + (ar ? 'أجبت عن ' : 'Answered ') + answeredCount + ' ' + (ar ? 'من' : 'of') + ' ' + e.items.length + '</span><span class="hx-progress-line"><span class="hx-progress-fill" style="width:' + Math.round(answeredCount / e.items.length * 100) + '%"></span></span></div>';
    if (e.result) {
        var pct = Math.round(e.result.right / e.result.total * 100);
        html += '<div class="hx-result ' + (pct >= 70 ? 'is-right' : 'is-wrong') + '">' +
            (ar ? 'نتيجتك: ' : 'Your score: ') + e.result.right + ' / ' + e.result.total + ' (' + pct + '%)</div>';
    } else if (!answered) {
        html += '<p class="caption">' + (ar ? 'جاوب على كل الأسئلة وبعدها اضغط صحّح. ترتيب الأسئلة والاختيارات عشوائي كل محاولة.' : 'Answer every question, then check. Question and option order is random each attempt.') + '</p>';
    }
    e.items.forEach(function (it, i) {
        var picked = e.answers[i];
        var show = !!e.result;
        html += '<div class="hx-q"><div class="hx-q-text">' + (i + 1) + '. ' + esc(t(it.q.q)) + '</div><div class="hx-opts">';
        it.order.forEach(function (oi, pos) {
            var opt = it.q.opts[oi];
            var cls = 'hx-opt';
            if (picked === pos) cls += ' is-picked';
            if (show && pos === it.answer) cls += ' is-right';
            if (show && picked === pos && pos !== it.answer) cls += ' is-wrong';
            html += '<button type="button" class="' + cls + '" data-pick="' + i + ':' + pos + '"' + (show ? ' disabled' : '') + ' aria-pressed="' + (picked === pos ? 'true' : 'false') + '"><span class="hx-opt-mark"></span><span>' + esc(t(opt)) + '</span></button>';
        });
        html += '</div>';
        if (show) {
            html += '<div class="hx-why"><strong>' + (ar ? 'الشرح: ' : 'Why: ') + '</strong>' + esc(t(it.q.why)) + '<div class="hx-term-src">' + esc(refText(it.q.ref)) + '</div></div>';
        }
        html += '</div>';
    });
    if (!e.result) html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="exam-submit"' + (answered ? '' : ' disabled') + '>' + (ar ? 'صحّح الامتحان' : 'Check the exam') + '</button>' + (answered ? '' : '<span class="hx-hint">' + (ar ? 'جاوب على كل الأسئلة الأول.' : 'Answer every question first.') + '</span>') + '</div>';
    else html += '<div class="hx-cta"><button type="button" class="hx-primary" data-action="exam" data-scope="' + e.scope + '">' + (ar ? 'محاولة جديدة' : 'New attempt') + '</button> <button type="button" class="hx-quiet" data-go="home">' + (ar ? 'رجوع' : 'Back') + '</button></div>';
    return html;
}
function attemptsBlock() {
    var log = store.get('attempts', []);
    if (!log.length) return '';
    var ar = state.lang === 'ar';
    var rows = log.slice(0, 5).map(function (a) {
        var scope = a.scope === 'all' ? (ar ? 'شامل' : 'comprehensive') : a.scope;
        return '<li>' + a.right + '/' + a.total + ' — ' + esc(scope) + ' — ' + esc(a.ts.slice(0, 10)) + '</li>';
    }).join('');
    return '<h2>' + (ar ? 'آخر المحاولات' : 'Recent attempts') + '</h2><ul class="bullets">' + rows + '</ul>';
}



/* ============================================================
   Printable summaries: one page per module
   ============================================================ */
function moduleLessons(id) {
    var ids = [];
    C.tracks.filter(function (t) { return t.module === id; }).forEach(function (t) { (t.lessonIds || []).forEach(function (l) { ids.push(l); }); });
    return ids.map(function (l) { return C.lessons[lessonIndex(l)]; }).filter(Boolean);
}
function moduleTerms(id) {
    var text = moduleLessons(id).map(function (l) { return JSON.stringify(l); }).join(' ');
    return C.glossary.filter(function (g) { return g.term && text.indexOf(g.term.ar) >= 0; }).slice(0, 10);
}
function renderSummaryIndex() {
    var u = ui();
    var html = '<h2>' + u.summary + '</h2><p class="caption">' + u.summaryHint + '</p><div class="hx-list">';
    C.modules.forEach(function (m, i) {
        var data = (window.MODULE_SUMMARY || {})[m.id];
        html += '<button type="button" class="hx-card" data-go="summary:' + m.id + '">' +
            '<span class="hx-card-num">' + (i + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(m.title)) + '</span>' +
            '<span class="hx-card-meta">' + (data ? (data.points.length + ' ' + u.summaryPoints + ' · ' + data.limits.length + ' ' + u.summaryLimits) : u.soon) + '</span></span>' +
            '<span class="hx-status">' + openPracticeLabel() + '</span></button>';
    });
    html += '</div>';
    return html;
}
function renderSummary(id) {
    var u = ui();
    var m = C.modules.filter(function (x) { return x.id === id; })[0];
    var data = (window.MODULE_SUMMARY || {})[id];
    if (!m) return '<p>' + u.soon + '</p>';
    var meta = (window.EXTRA_MODULE_META || {})[id];
    var html = '<div class="hx-sumprint">';
    html += '<button type="button" class="hx-quiet hx-back hx-noprint" data-go="summary">' + u.back + '</button>';
    html += '<h2>' + esc(t(m.title)) + '</h2>';
    html += '<p class="hx-sumhead">' + u.brand + ' — ' + u.summary + ' · ' + new Date().toISOString().slice(0, 10) + '</p>';
    if (meta) {
        html += '<p class="hx-summeta">' + (state.lang === 'ar' ? 'الإصدار المبني عليه: ' : 'Built on: ') + esc(t(meta.v)) + ' · ' + (state.lang === 'ar' ? 'آخر مراجعة: ' : 'Last reviewed: ') + esc(meta.r) + '</p>';
    }
    if (!data) return html + '<p class="caption">' + u.soon + '</p></div>';
    html += '<div class="hx-sumsec"><h3>' + u.summaryPoints + '</h3><ul class="bullets">';
    data.points.forEach(function (p) { html += '<li>' + esc(t(p)) + '</li>'; });
    html += '</ul></div>';
    html += '<div class="hx-sumsec"><h3>' + u.summaryLimits + '</h3><ul class="bullets hx-sumlimits">';
    data.limits.forEach(function (p) { html += '<li>' + esc(t(p)) + '</li>'; });
    html += '</ul></div>';
    var terms = moduleTerms(id);
    if (terms.length) {
        html += '<div class="hx-sumsec"><h3>' + u.summaryTerms + '</h3><dl class="hx-sumterms">';
        terms.forEach(function (g) {
            html += '<dt>' + esc(t(g.term)) + '</dt><dd>' + esc(t(g.def)) + (g.src ? ' <span class="hx-sumref">(' + esc(g.src) + ')</span>' : '') + '</dd>';
        });
        html += '</dl></div>';
    }
    html += '<p class="hx-sumnote">' + u.summaryNote + '</p>';
    html += '<div class="hx-cta hx-noprint"><button type="button" class="hx-primary" data-action="print">' + u.printBtn + '</button></div>';
    html += '</div>';
    return html;
}

/* migrate: lessons already completed count as every item mastered */
C.lessons.forEach(function (l) {
    if (isDone(l.id) && !state.items[l.id]) {
        state.items[l.id] = {};
        l.quiz.forEach(function (_, qi) { state.items[l.id][qi] = 1; });
        store.set('items', state.items);
    }
});

/* ============================================================
   Spaced repetition: wrong answers come back after 1, 3, 7, 21 days
   ============================================================ */
var REVIEW_STEPS = [1, 3, 7, 21];
var DAY = 86400000;
function reviewLoad() { return store.get('review', []); }
function reviewSave(list) { store.set('review', list); }
function reviewAdd(lid, qi) {
    var list = reviewLoad();
    var found = null;
    list.forEach(function (r) { if (r.lid === lid && r.qi === qi) { found = r; } });
    if (found) { found.step = 0; found.due = Date.now() + DAY; }
    else { list.push({ lid: lid, qi: qi, step: 0, due: Date.now() + DAY, added: new Date().toISOString().slice(0, 10) }); }
    reviewSave(list);
}
function reviewAnswer(lid, qi, correct) {
    var list = reviewLoad();
    var next = [];
    list.forEach(function (r) {
        if (r.lid !== lid || r.qi !== qi) { next.push(r); return; }
        if (!correct) { r.step = 0; r.due = Date.now() + DAY; next.push(r); return; }
        r.step = (r.step || 0) + 1;
        if (r.step >= REVIEW_STEPS.length) { return; }
        r.due = Date.now() + REVIEW_STEPS[r.step] * DAY;
        next.push(r);
    });
    reviewSave(next);
}
function reviewDue() {
    var now = Date.now();
    return reviewLoad().filter(function (r) { return r.due <= now; });
}
function renderReview() {
    var ar = state.lang === 'ar';
    var due = reviewDue();
    var all = reviewLoad();
    var html = '<h2>' + ui().review + '</h2>';
    html += '<p class="caption">' + (ar ? 'في القائمة: ' : 'In the list: ') + all.length + ' · ' + (ar ? 'مستحق الآن: ' : 'due now: ') + due.length + '</p>';
    html += '<p class="caption">' + ui().reviewHint + '</p>';
    if (!due.length) return html + '<div class="hx-empty"><div class="hx-error-title">' + ui().reviewEmpty + '</div></div>';
    due.slice(0, 20).forEach(function (r, i) {
        var lesson = C.lessons[lessonIndex(r.lid)];
        if (!lesson) return;
        var q = lesson.quiz[r.qi];
        if (!q) return;
        html += '<div class="hx-q"><div class="hx-q-meta">' + esc(t(lesson.title)) + '</div><div class="hx-q-text">' + (i + 1) + '. ' + esc(t(q.q)) + '</div><div class="hx-opts">';
        shuffle(q.opts.map(function (_, oi) { return oi; })).forEach(function (oi) {
            html += '<button type="button" class="hx-opt" data-rpick="' + i + ':' + oi + '"><span class="hx-opt-mark"></span><span>' + esc(t(q.opts[oi])) + '</span></button>';
        });
        html += '</div></div>';
    });
    return html;
}


window.hxGlobalSearch = function (el) {
    var q = (el.value || '').trim().toLowerCase();
    var box = document.getElementById('hx-search-results');
    if (!box) return;
    if (q.length < 2) { box.innerHTML = ''; return; }
    var lessonHits = C.lessons.filter(function (l) {
        return [t(l.title), t(l.goal), (l.refs || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    }).slice(0, 8);
    var formHits = C.forms.filter(function (f) {
        return [t(f.title), t(f.purpose), f.ref].join(' ').toLowerCase().indexOf(q) >= 0;
    }).slice(0, 5);
    var html = lessonHits.map(function (l) {
        return '<button type="button" class="hx-card" data-go="lesson:' + l.id + '"><span class="hx-card-num">' + (displayIndex(l.id) + 1) + '</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(l.title)) + '</span><span class="hx-card-meta">' + (state.lang === 'ar' ? 'درس' : 'Lesson') + '</span></span><span class="hx-status">' + (isUnlocked(l.id) ? ui().open : ui().locked) + '</span></button>';
    }).join('') + formHits.map(function (f) {
        return '<button type="button" class="hx-card" data-go="form:' + f.id + '"><span class="hx-card-num">F</span><span class="hx-card-body"><span class="hx-card-title">' + esc(t(f.title)) + '</span><span class="hx-card-meta">' + esc(refText(f.ref)) + '</span></span><span class="hx-status">' + ui().openForm + '</span></button>';
    }).join('');
    box.innerHTML = html || '<div class="hx-empty">' + (state.lang === 'ar' ? 'مفيش نتائج مطابقة.' : 'No matching results.') + '</div>';
};
window.hxImportProgress = function (input) {
    var file = input.files && input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
        try {
            var data = JSON.parse(String(reader.result || ''));
            if (!data || data.app !== 'qa-food-safety') throw new Error('bad file');
            state.progress = data.progress || { done: [] };
            state.items = data.items || {};
            state.ratings = data.skills || {};
            state.passed = data.passed || [];
            save(); store.set('items', state.items); store.set('skills', state.ratings); store.set('project.passed', state.passed);
            if (data.review) reviewSave(data.review);
            if (data.attempts) store.set('attempts', data.attempts);
            render();
            window.alert(state.lang === 'ar' ? 'تم استيراد التقدم بنجاح.' : 'Progress imported successfully.');
        } catch (e) {
            window.alert(state.lang === 'ar' ? 'الملف مش صالح لاستيراد التقدم.' : 'That file is not a valid progress export.');
        }
    };
    reader.readAsText(file);
};
loadExam();
state.view = viewFromRoute();
if (!window.location.hash) {
    var initialRoute = routeFor(state.view);
    if (window.history && window.history.replaceState) window.history.replaceState(null, '', initialRoute);
}
render();
})();
