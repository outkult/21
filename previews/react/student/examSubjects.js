const subjects={
  'Анатомия':{"en":"Anatomy","fr":"Anatomie","ar":"التشريح","fa":"کالبدشناسی"},
  'Иностранный язык':{"en":"Foreign language","fr":"Langue étrangère","ar":"اللغة الأجنبية","fa":"زبان خارجی"},
  'Гистология, эмбриология, цитология':{"en":"Histology, embryology, cytology","fr":"Histologie, embryologie, cytologie","ar":"علم الأنسجة والأجنة والخلايا","fa":"بافت‌شناسی، جنین‌شناسی و سلول‌شناسی"},
  'Медицинская физика':{"en":"Medical physics","fr":"Physique médicale","ar":"الفيزياء الطبية","fa":"فیزیک پزشکی"},
  'Биология':{"en":"Biology","fr":"Biologie","ar":"علم الأحياء","fa":"زیست‌شناسی"},
  'Фармакология':{"en":"Pharmacology","fr":"Pharmacologie","ar":"علم الأدوية","fa":"داروشناسی"},
  'Философия':{"en":"Philosophy","fr":"Philosophie","ar":"الفلسفة","fa":"فلسفه"},
  'Химия':{"en":"Chemistry","fr":"Chimie","ar":"الكيمياء","fa":"شیمی"},
  'История России':{"en":"Russian history","fr":"Histoire de la Russie","ar":"تاريخ روسيا","fa":"تاریخ روسیه"},
  'Пропедевтика внутренних болезней':{"en":"Introduction to internal medicine","fr":"Propédeutique médicale","ar":"مقدمة في الطب الباطني","fa":"مقدمات پزشکی داخلی"},
  'Материаловедение в ортопедической практике':{"en":"Materials in prosthodontics","fr":"Matériaux en prothèse dentaire","ar":"مواد التعويضات السنية","fa":"مواد پروتز دندان"},
  'Патологическая анатомия':{"en":"Pathological anatomy","fr":"Anatomie pathologique","ar":"التشريح المرضي","fa":"کالبدشناسی آسیب‌شناختی"},
  'Основы материаловедения в стоматологии':{"en":"Dental materials","fr":"Matériaux dentaires","ar":"مواد طب الأسنان","fa":"مواد دندانپزشکی"},
  'Патофизиология':{"en":"Pathophysiology","fr":"Physiopathologie","ar":"الفيزيولوجيا المرضية","fa":"پاتوفیزیولوژی"},
  'Лучевая диагностика':{"en":"Diagnostic imaging","fr":"Imagerie médicale","ar":"التصوير التشخيصي","fa":"تصویربرداری تشخیصی"},
  'Топографическая анатомия и оперативная хирургия':{"en":"Topographic anatomy and operative surgery","fr":"Anatomie topographique et chirurgie opératoire","ar":"التشريح الطبوغرافي والجراحة العملية","fa":"کالبدشناسی موضعی و جراحی عملی"},
  'Общественное здоровье и здравоохранение, экономика здравоохранения':{"en":"Public health and health economics","fr":"Santé publique et économie de la santé","ar":"الصحة العامة واقتصاديات الصحة","fa":"بهداشت عمومی و اقتصاد سلامت"},
  'Госпитальная хирургия':{"en":"Hospital surgery","fr":"Chirurgie hospitalière","ar":"جراحة المستشفيات","fa":"جراحی بیمارستانی"},
  'Травматология, ортопедия':{"en":"Traumatology and orthopedics","fr":"Traumatologie et orthopédie","ar":"الإصابات وجراحة العظام","fa":"تروما و ارتوپدی"},
  'Фтизиатрия':{"en":"Tuberculosis medicine","fr":"Phtisiologie","ar":"طب السل","fa":"بیماری سل"},
  'Госпитальная педиатрия':{"en":"Hospital pediatrics","fr":"Pédiatrie hospitalière","ar":"طب الأطفال بالمستشفى","fa":"اطفال بیمارستانی"},
  'Детская хирургия':{"en":"Pediatric surgery","fr":"Chirurgie pédiatrique","ar":"جراحة الأطفال","fa":"جراحی کودکان"}
}

export function subjectName(subject,lang){
  return subjects[subject]?.[lang]||subject
}
