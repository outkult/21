const demoCards=new Set(['2.23','2.24','2.25','2.38','3.29'])

// Each range ends at a stable course question number, never a translated string or array index.
const labels={
  spleenGlands:'Селезенка и эндокринные железы|Spleen and endocrine glands|Rate et glandes endocrines|الطحال والغدد الصماء|طحال و غدد درون‌ریز|प्लीहा और अंतःस्रावी ग्रंथियाँ',
  muscleHead:'Мышцы. Голова и шея|Muscles, head and neck|Muscles, tête et cou|العضلات والرأس والعنق|عضلات، سر و گردن|पेशियाँ, सिर और गर्दन',
  muscleNerveNodes:'Мышечная и нервная ткани, лимфоузлы|Muscle and nerve tissue, lymph nodes|Tissus musculaire et nerveux, nœuds lymphatiques|النسيجان العضلي والعصبي والعقد اللمفية|بافت عضلانی و عصبی و گره‌های لنفی|पेशी और तंत्रिका ऊतक, लसीका ग्रंथियाँ',
  lymphOrgans:'Органы кроветворения и иммунитета|Hematopoietic and immune organs|Organes hématopoïétiques et immunitaires|أعضاء تكوين الدم والمناعة|اندام‌های خون‌ساز و ایمنی|रक्तनिर्माण और प्रतिरक्षा के अंग',
  tonsilsSaliva:'Миндалины и слюнные железы|Tonsils and salivary glands|Tonsilles et glandes salivaires|اللوزات والغدد اللعابية|لوزه‌ها و غدد بزاقی|टॉन्सिल और लार ग्रंथियाँ',
  oralGrowth:'Развитие зубов и лица|Tooth and facial development|Développement dentaire et facial|تطور الأسنان والوجه|تکامل دندان‌ها و صورت|दाँतों और चेहरे का विकास',
  basics:'Общие вопросы|Foundations|Généralités|مبادئ عامة|مبانی',
  bones:'Кости и соединения|Bones and joints|Os et articulations|العظام والمفاصل|استخوان‌ها و مفاصل',
  skull:'Череп|Skull|Crâne|الجمجمة|جمجمه',
  trunk:'Позвоночник и грудная клетка|Spine and thorax|Rachis et thorax|العمود الفقري والصدر|ستون مهره‌ها و قفسه سینه',
  arm:'Верхняя конечность|Upper limb|Membre supérieur|الطرف العلوي|اندام فوقانی',
  leg:'Нижняя конечность|Lower limb|Membre inférieur|الطرف السفلي|اندام تحتانی',
  neck:'Мышцы головы и шеи|Head and neck muscles|Muscles de la tête et du cou|عضلات الرأس والعنق|عضلات سر و گردن',
  muscles:'Мышцы туловища|Trunk muscles|Muscles du tronc|عضلات الجذع|عضلات تنه',
  arms:'Мышцы верхней конечности|Upper limb muscles|Muscles du membre supérieur|عضلات الطرف العلوي|عضلات اندام فوقانی',
  legs:'Мышцы нижней конечности и таза|Leg and pelvic muscles|Muscles du membre inférieur et du bassin|عضلات الطرف السفلي والحوض|عضلات اندام تحتانی و لگن',
  chest:'Мышцы грудной клетки|Thoracic muscles|Muscles du thorax|عضلات الصدر|عضلات قفسه سینه',
  vagus:'IX–XII пары черепных нервов|Cranial nerves IX–XII|Nerfs crâniens IX–XII|الأعصاب القحفية IX–XII|اعصاب جمجمه‌ای IX–XII',
  dental:'Группы зубов и прикус|Tooth groups and occlusion|Groupes dentaires et occlusion|مجموعات الأسنان والإطباق|گروه‌های دندانی و اکلوژن',
  excitable:'Мышечная и нервная ткани|Muscle and nerve tissue|Tissus musculaire et nerveux|الأنسجة العضلية والعصبية|بافت عضلانی و عصبی',
  cardio:'Сердечно-сосудистые средства|Cardiovascular drugs|Médicaments cardiovasculaires|أدوية القلب والأوعية|داروهای قلبی عروقی',
  special:'Специальная фармакология|Special pharmacology|Pharmacologie spéciale|علم الأدوية الخاص|داروشناسی اختصاصی',
  gut:'Пищеварительный тракт|Digestive tract|Tube digestif|القناة الهضمية|لوله گوارش',
  bowel:'Кишечник|Intestines|Intestin|الأمعاء|روده',
  glands:'Пищеварительные железы и брюшина|Digestive glands and peritoneum|Glandes digestives et péritoine|الغدد الهضمية والصفاق|غدد گوارشی و صفاق',
  lungs:'Дыхательная система|Respiratory system|Appareil respiratoire|الجهاز التنفسي|دستگاه تنفس',
  kidney:'Мочевая система|Urinary system|Appareil urinaire|الجهاز البولي|دستگاه ادراری',
  sex:'Половая система|Reproductive system|Appareil reproducteur|الجهاز التناسلي|دستگاه تولید مثل',
  endocrine:'Эндокринная система|Endocrine system|Système endocrinien|جهاز الغدد الصماء|دستگاه درون‌ریز',
  heart:'Сердце и кровообращение|Heart and circulation|Cœur et circulation|القلب والدورة الدموية|قلب و گردش خون',
  headFlow:'Сосуды головы и шеи|Head and neck vessels|Vaisseaux de la tête et du cou|أوعية الرأس والعنق|رگ‌های سر و گردن',
  upperFlow:'Сосуды верхней конечности|Upper limb vessels|Vaisseaux du membre supérieur|أوعية الطرف العلوي|رگ‌های اندام فوقانی',
  lowerFlow:'Сосуды таза и нижней конечности|Pelvic and leg vessels|Vaisseaux du bassin et du membre inférieur|أوعية الحوض والطرف السفلي|رگ‌های لگن و اندام تحتانی',
  vessels:'Сосуды туловища|Trunk vessels|Vaisseaux du tronc|أوعية الجذع|رگ‌های تنه',
  lymph:'Лимфатическая система|Lymphatic system|Système lymphatique|الجهاز اللمفاوي|دستگاه لنفاوی',
  cord:'Нервная система и спинной мозг|Nervous system and spinal cord|Système nerveux et moelle épinière|الجهاز العصبي والنخاع الشوكي|دستگاه عصبی و نخاع',
  brain:'Головной мозг|Brain|Encéphale|الدماغ|مغز',
  paths:'Проводящие пути|Neural pathways|Voies nerveuses|المسارات العصبية|مسیرهای عصبی',
  autonomous:'Вегетативная нервная система|Autonomic nervous system|Système nerveux autonome|الجهاز العصبي الذاتي|دستگاه عصبی خودمختار',
  senses:'Органы чувств|Sense organs|Organes des sens|أعضاء الحس|اندام‌های حسی',
  cranial:'Черепные нервы|Cranial nerves|Nerfs crâniens|الأعصاب القحفية|اعصاب جمجمه‌ای',
  hearing:'Слух и равновесие|Hearing and balance|Audition et équilibre|السمع والتوازن|شنوایی و تعادل',
  nerves:'Сплетения и периферические нервы|Plexuses and peripheral nerves|Plexus et nerfs périphériques|الضفائر والأعصاب الطرفية|شبکه‌ها و اعصاب محیطی',
  mouth:'Полость рта|Oral cavity|Cavité buccale|جوف الفم|حفره دهان',
  teeth:'Зубы и пародонт|Teeth and periodontium|Dents et parodonte|الأسنان ودواعمها|دندان‌ها و بافت نگهدارنده',
  eruption:'Развитие зубов|Tooth development|Développement dentaire|تطور الأسنان|رشد دندان‌ها',
  saliva:'Слюнные железы|Salivary glands|Glandes salivaires|الغدد اللعابية|غدد بزاقی',
  tissues:'Ткани|Tissues|Tissus|الأنسجة|بافت‌ها',
  connective:'Соединительная ткань|Connective tissue|Tissu conjonctif|النسيج الضام|بافت همبند',
  nervous:'Нервная система|Nervous system|Système nerveux|الجهاز العصبي|دستگاه عصبی',
  proteins:'Аминокислоты и белки|Amino acids and proteins|Acides aminés et protéines|الأحماض الأمينية والبروتينات|اسیدهای آمینه و پروتئین‌ها',
  enzymes:'Ферменты|Enzymes|Enzymes|الإنزيمات|آنزیم‌ها',
  energy:'Энергетический обмен|Energy metabolism|Métabolisme énergétique|استقلاب الطاقة|سوخت‌وساز انرژی',
  sugar:'Обмен углеводов|Carbohydrate metabolism|Métabolisme des glucides|استقلاب الكربوهيدرات|سوخت‌وساز کربوهیدرات‌ها',
  fats:'Обмен липидов|Lipid metabolism|Métabolisme des lipides|استقلاب الدهون|سوخت‌وساز چربی‌ها',
  amino:'Обмен аминокислот|Amino acid metabolism|Métabolisme des acides aminés|استقلاب الأحماض الأمينية|سوخت‌وساز اسیدهای آمینه',
  complex:'Обмен сложных белков|Complex protein metabolism|Métabolisme des protéines complexes|استقلاب البروتينات المعقدة|سوخت‌وساز پروتئین‌های پیچیده',
  hormones:'Гормоны|Hormones|Hormones|الهرمونات|هورمون‌ها',
  blood:'Биохимия крови|Blood biochemistry|Biochimie du sang|الكيمياء الحيوية للدم|بیوشیمی خون',
  metabolism:'Обмен веществ в органах|Organ metabolism|Métabolisme des organes|الاستقلاب في الأعضاء|سوخت‌وساز اندام‌ها',
  protozoa:'Простейшие|Protozoa|Protozoaires|الأوليات|تک‌یاخته‌ها',
  worms:'Гельминты|Helminths|Helminthes|الديدان الطفيلية|کرم‌های انگلی',
  insects:'Членистоногие|Arthropods|Arthropodes|مفصليات الأرجل|بندپایان',
  growth:'Развитие организма|Development|Développement|نمو الكائن الحي|رشد جاندار',
  genetics:'Генетика|Genetics|Génétique|الوراثة|ژنتیک',
  receptors:'Рецепторы и механизмы действия|Receptors and mechanisms|Récepteurs et mécanismes|المستقبلات وآليات التأثير|گیرنده‌ها و سازوکار اثر',
  kinetics:'Фармакокинетика|Pharmacokinetics|Pharmacocinétique|الحرائك الدوائية|فارماکوکینتیک',
  clot:'Гемостаз|Hemostasis|Hémostase|الإرقاء|هموستاز',
  pain:'Обезболивание|Pain control|Analgésie|تسكين الألم|کنترل درد',
  immune:'Воспаление и иммунитет|Inflammation and immunity|Inflammation et immunité|الالتهاب والمناعة|التهاب و ایمنی',
  therapy:'Фармакотерапия|Pharmacotherapy|Pharmacothérapie|العلاج الدوائي|دارودرمانی',
  antibiotic:'Противомикробные средства|Antimicrobials|Antimicrobiens|مضادات الميكروبات|داروهای ضدمیکروبی',
  safety:'Безопасность лекарств|Drug safety|Sécurité des médicaments|سلامة الأدوية|ایمنی دارو',
  research:'Исследования и выбор терапии|Evidence and treatment selection|Études et choix du traitement|الدراسات واختيار العلاج|پژوهش و انتخاب درمان',
}
const pharmacology='7 receptors 14 kinetics 24 autonomous 31 heart 37 cardio 40 clot 50 nervous 53 pain 58 immune 61 hormones 65 therapy 75 antibiotic 80 special'
const courses={
  'anatomy-year2-2026/ru':[
    '7 basics',
    '4 bones 14 skull 18 trunk 23 arm 29 leg 34 muscleHead 36 chest 39 arms 42 muscles 47 legs',
    '9 gut 14 bowel 21 glands 29 lungs 34 kidney 41 sex',
    '4 spleenGlands',
    '5 heart 11 headFlow 15 upperFlow 21 vessels 26 lowerFlow 29 lymph',
    '2 cord 13 brain 16 paths 18 autonomous 21 senses 25 cranial 28 hearing 32 vagus 40 nerves'],
  'histology-year2-2026/ru':[
    '3 tissues 11 connective 14 muscleNerveNodes',
    '4 nervous 6 senses 10 heart 12 lymphOrgans 18 gut 23 endocrine 25 lungs 27 kidney 30 sex',
    '4 tonsilsSaliva 12 mouth 19 teeth 26 oralGrowth'],
  'anatomy-year2-2026':[
    '8 basics',
    '6 bones 16 skull 20 trunk 25 arm 32 leg 37 neck 39 chest 43 arms 47 muscles 54 legs',
    '10 gut 15 bowel 23 glands 31 lungs 36 kidney 43 sex','3 endocrine',
    '5 heart 11 headFlow 15 upperFlow 22 vessels 28 lowerFlow 32 lymph',
    '5 cord 17 brain 21 paths 24 autonomous 28 senses 32 cranial 35 hearing 39 vagus 47 nerves'],
  'dentistry-anatomy-2026-sem2':[
    '4 basics','9 bones 14 muscles 16 arms 20 legs','7 gut 12 glands 16 lungs 18 kidney 23 sex 25 endocrine',
    '4 heart 8 upperFlow 13 vessels 16 lowerFlow 20 lymph','2 cord 12 brain 15 paths 18 autonomous 26 nerves',
    '14 skull 19 neck 24 mouth 29 eruption 38 teeth 45 dental 47 saliva 51 lungs 62 headFlow 66 senses 71 cranial 74 hearing 79 vagus'],
  'histology-year2-2026':['3 tissues 11 connective 14 excitable','4 nervous 6 senses 10 heart 12 lymph 18 gut 23 endocrine 25 lungs 27 kidney 30 sex','8 mouth 12 growth 15 saliva 26 teeth'],
  'medicine-biochemistry-2025-sem4':['9 proteins 17 enzymes 23 energy 32 sugar 42 fats 55 amino 60 complex 67 blood 71 metabolism 79 hormones'],
  'dentistry-biochemistry-2025-sem4':['12 proteins 20 enzymes 26 energy 33 sugar 43 fats 56 amino 61 complex 67 hormones 73 blood 77 metabolism 83 mouth'],
  'medicine-biology-2026-sem2':['5 basics 13 protozoa 28 worms 33 insects 42 growth 47 genetics'],
  'medicine-pharmacology-2024-sem6':[pharmacology],
  'dentistry-pharmacology-2024-sem5':[pharmacology],
  'pharmacy-clinical-pharmacology-2023-sem8':['8 basics 14 research 20 safety 31 antibiotic 40 heart 45 lungs 52 gut 55 therapy 61 clot 63 pain'],
}

export function topicRows(cards,bank,lang,title){
  // The server identifies the exam list in the card ID, independently of reading language.
  const list=String(cards[0]?.id).startsWith(bank+'/ru/')?bank+'/ru':bank
  const sections=courses[list]?.map(text=>Array.from(text.matchAll(/(\d+) (\w+)/g),m=>[+m[1],m[2]]))
  const rows=new Map()
  const locale=['ru','en','fr','ar','fa'].indexOf(lang)
  for(const card of cards){
    const parts=String(card.id).split('/').pop().split('.')
    const n=Number(parts.pop())
    const section=parts[0]??'1'
    const index=Number(section)||['','I','II','III','IV','V','VI'].indexOf(section)
    const range=sections?.[index-1]?.find(([end])=>n<=end)
    const key=range?index+'.'+range[0]:'other'
    if(!rows.has(key)){
      const name=range?labels[range[1]].split('|')[locale]:title
      rows.set(key,{key,name,cards:[],color:rows.size%7})
    }
    const row=rows.get(key)
    const highlighted=list==='anatomy-year2-2026'&&demoCards.has(card.id.split('/').at(-1))
    // Older Anatomy bundles encode the Expert section in the question ID.
    const anatomySection=bank==='anatomy-year2-2026'&&range ? index : undefined
    row.cards.push({...card,anatomySection,highlighted,number:row.cards.length+1})
  }
  return [...rows.values()]
}

// A single path suggests the lines of the prompt without typesetting a second question.
export function silhouette(prompt){
  let x=0,y=2,d=''
  for(const word of prompt.trim().split(/\s+/)){
    const width=Math.min(38,word.length*2)
    if(x+width>39){
      if(y===32)break
      x=0
      y+=5
    }
    d+='M'+x+' '+y+'h'+width
    x+=width+3
  }
  return {d,height:y+2}
}

// A scheduled review interrupts the sequence for one turn, then resumes at the next unread position.
export function ratedCard(cards,current,again,queue=[],resumeId){
  const next=cards.findIndex(c=>c.id===resumeId)
  const cursor=next<0?(current+1)%cards.length:next
  const [due,waiting]=queue
  const retry=due==null?-1:cards.findIndex(c=>c.id===due)
  const interrupt=retry>=0 && retry!==current && retry!==cursor
  const index=interrupt?retry:cursor
  return {index,resumeId:interrupt?cards[cursor].id:null,
    queue:[waiting??null,again?cards[current].id:null].map(id=>id===cards[index].id?null:id)}
}
