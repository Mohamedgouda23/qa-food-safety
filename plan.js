/* Worked HACCP plan data — loaded before app.js */
var pair = function (ar, en) { return { ar: ar, en: en }; };
window.PLAN_DATA = {
    title: pair('خطة هاسب منفّذة — مصنع النيل للألبان', 'Worked HACCP plan — El-Nile Dairy'),
    cardMeta: pair('إجابة مرجعية كاملة على خط الموتزاريلا. كل قسم بيفتح بعد تسليم المرحلة اللي بتبنيه في المشروع.', 'A complete reference answer for the mozzarella line. Each section opens after you submit the project stage that builds it.'),
    open: pair('افتح', 'Open'),
    locked: pair('مقفول', 'Locked'),
    intro: pair('دي خطة هاسب كاملة متعبّية على خط موتزاريلا مجهزة للبيتزا، عبوة 2 كجم. مش نموذج فاضي: كل جدول فيه قرار وأرقام. استخدمها للمقارنة بعد ما تسلّم المرحلة بتاعتك، عشان تشوف الفرق بين اللي كتبته واللي المفروض يكون موجود.', 'This is a complete HACCP plan filled in for a pizza-style mozzarella line, 2 kg packs. It is not a blank template: every table carries a decision and numbers. Use it to compare after you submit your own stage, to see the difference between what you wrote and what should be there.'),
    lockNote: pair('القسم ده بيتربط بالمرحلة: ', 'This section belongs to stage: '),
    lockedHint: pair('سلّم المرحلة الأول، وبعدها القسم يفتح تلقائي كمقارنة.', 'Submit that stage first; the section then opens automatically as a comparison.'),
    sections: []
};

PLAN_DATA.sections = [
    { id: 'pl1', stage: 'p1', title: pair('1. وصف المنتج والاستخدام المقصود', '1. Product description and intended use'),
      blocks: [
        { t: 'table', caption: pair('ورقة وصف المنتج', 'Product description sheet'),
          head: [pair('البند', 'Item'), pair('القيمة', 'Value'), pair('المصدر', 'Source')],
          rows: [
            [pair('اسم المنتج', 'Product name'), pair('جبن موتزاريلا مجهزة للبيتزا، عبوة 2 كجم', 'Pizza-style mozzarella, 2 kg pack'), pair('مواصفة المنتج', 'Product specification')],
            [pair('التركيب', 'Composition'), pair('حليب بقري طازج، ملح، منفحة، بادئات، ماء تمليح', 'Fresh cow milk, salt, rennet, starter cultures, brining water'), pair('تركيبة معتمدة', 'Approved recipe')],
            [pair('pH', 'pH'), pair('5.2 – 5.4', '5.2 – 5.4'), pair('تحليل معملي لكل دفعة', 'Lab test per batch')],
            [pair('النشاط المائي', 'Water activity'), pair('0.96 – 0.98', '0.96 – 0.98'), pair('تحليل دوري', 'Periodic test')],
            [pair('الصلاحية', 'Shelf life'), pair('شهر (30 يوم) على 4°م للفريش؛ سنة على -18°م للمجمد', 'One month (30 days) at 4°C fresh; one year at -18°C frozen'), pair('دراسة صلاحية موثقة', 'Documented shelf-life study')],
            [pair('التعبئة', 'Packaging'), pair('عبوة PE 2 كجم، غطاء محكم، غاز معدل اختياري', '2 kg PE pack, tight lid, optional modified atmosphere'), pair('مواصفة التغليف', 'Packaging specification')],
            [pair('التخزين والتوزيع', 'Storage and distribution'), pair('4°م ±1، سلسلة تبريد كاملة', '4°C ±1, full cold chain'), pair('خطة التوزيع', 'Distribution plan')],
            [pair('الاستخدام المقصود', 'Intended use'), pair('يُذاب على البيتزا ويُستهلك مطبوخًا، مش للأكل المباشر من العبوة', 'Melted on pizza and eaten cooked, not eaten straight from the pack'), pair('بيان الاستخدام', 'Intended-use statement')],
            [pair('المستخدمون', 'Consumers'), pair('عامة الجمهور، بما فيهم الأطفال وكبار السن', 'General public, including children and elderly'), pair('تقييم الفئة الحساسة', 'Sensitive group assessment')],
            [pair('مسببات الحساسية', 'Allergens'), pair('ألبان (لاكتوز) — تُعلن على البطاقة', 'Milk (lactose), declared on the label'), pair('بطاقة المنتج', 'Product label')]
          ] },
        { t: 'note', tone: 'note', title: pair('ليه البند ده مهم', 'Why this matters'), ar: 'كل صف هنا بيتحول لسؤال في تحليل المخاطر: صلاحية الفريش شهر على 4°م معناها إن نمو الليستيريا في التبريد لازم يتحسب، وصلاحية المجمد سنة على -18°م لازم تتقيم لوحدها، والنشاط المائي العالي معناه إن المنتج غذاء قابل للنمو الميكروبي، والاستخدام «مطبوخ» بيقلل خطر الاستهلاك المباشر بس ما بيلغيهوش لأن التلوث ممكن يحصل بعد الطبخ على البيتزا.', en: 'Every row here becomes a question in the hazard analysis: a one-month fresh shelf life at 4°C means Listeria growth in chilled storage has to be assessed, and the one-year frozen shelf life at -18°C must be assessed separately, the high water activity means the product supports microbial growth, and the cooked use reduces but does not remove the risk, because contamination can happen after the pizza is baked.' }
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
            [pair('مسؤول الوردية', 'Shift lead'), pair('م. سامي عبد الرحمن (اسم افتراضي)', 'Eng. Sami Abdelrahman (fictional name)')]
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
