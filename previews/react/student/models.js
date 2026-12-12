export const modelPrompts={
  fa:{shoulder:'چگونه بازو را از پهلو بالا می‌بریم؟',hip:'چگونه ران را بالا می‌آوریم؟',
    atlas:'اطلس چگونه دور زائده دندانی مهره دوم می‌چرخد؟',osteon:'ساختار استئون چگونه است؟',
    elbow:'آرنج چگونه خم می‌شود؟',pupil:'مردمک چگونه به نور واکنش نشان می‌دهد؟'},
  ru:{shoulder:'Как мы отводим руку в сторону?',hip:'Как мы поднимаем бедро?',atlas:'Как атлант вращается вокруг зуба второго позвонка?',osteon:'Как устроен остеон?',
    elbow:'Как сгибается локоть?',pupil:'Как зрачок реагирует на свет?'},
  en:{shoulder:'How do we raise the arm sideways?',hip:'How do we lift the thigh?',atlas:'How does the atlas rotate around the dens?',osteon:'How is an osteon built?',
    elbow:'How does the elbow bend?',pupil:'How does the pupil respond to light?'},
  fr:{shoulder:'Comment lève-t-on le bras sur le côté ?',hip:'Comment fléchit-on la hanche ?',atlas:'Comment l’atlas tourne-t-il autour de la dent de l’axis ?',osteon:'Comment un ostéon est-il organisé ?',
    elbow:'Comment le coude se plie-t-il ?',pupil:'Comment la pupille réagit-elle à la lumière ?'},
  ar:{shoulder:'كيف نرفع الذراع جانبا؟',hip:'كيف نرفع الفخذ؟',atlas:'كيف تدور الفقرة الأطلسية حول سن المحور؟',osteon:'كيف تتكون الوحدة العظمية؟',
    elbow:'كيف ينثني المرفق؟',pupil:'كيف تستجيب الحدقة للضوء؟'},
}

export const threeLessons=['elbow','shoulder','hip','atlas','osteon']

export const modelKeywords={
  shoulder:['плечо','плечевой сустав','отведение плеча','shoulder','shoulder abduction','épaule','abduction du bras','الكتف','تبعيد الذراع'],
  hip:['бедро','тазобедренный сустав','сгибание бедра','hip','hip flexion','hanche','flexion de la hanche','الورك','ثني الفخذ'],
  atlas:['атлант','осевой позвонок','поворот головы','atlas','axis','dens','atlantoaxial joint','articulation atlanto-axoïdienne','الأطلس','الفقرة الأطلسية'],
  osteon:['остеон','гаверсов канал','osteon','haversian canal','ostéon','canal de Havers','الوحدة العظمية','قناة هافرس'],
  elbow:['локоть','локтевой сустав','сгибание локтя','разгибание локтя','elbow','elbow flexion',
    'coude','flexion du coude','المرفق','ثني المرفق','الكوع'],
  pupil:['зрачок','радужка','зрачковый рефлекс','pupil','iris','pupillary reflex',
    'pupille','réflexe pupillaire','الحدقة','القزحية','منعكس الحدقة'],
}

export const modelLabels={
  fa:{
    shoulder:{
      ends:['بازو پایین','بازو به پهلو'],control:'دور کردن بازو',image:'سر استخوان بازو در حفره گلنوئید کتف',
      notes:['سر گرد استخوان بازو در حفره کم‌عمق گلنوئید کتف قرار دارد.',
        'با بالا رفتن بازو از پهلو سر استخوان بازو در حفره حرکت می‌کند. کتف نیز می‌چرخد تا حفره رو به بالا قرار گیرد.'],
    },
    hip:{
      ends:['ایستاده','خم شدن'],control:'خم شدن ران',image:'نمای جانبی مفصل ران و بخش بالایی استخوان ران',
      notes:['سر استخوان ران در حفره عمیقی به نام استابولوم قرار دارد.',
        'هنگام بالا آوردن ران به سمت جلو سر استخوان ران در استابولوم می‌چرخد.'],
    },
    atlas:{
      ends:['چپ','راست'],control:'چرخش اطلس',image:'نمای بالایی اطلس و زائده دندانی با رباط عرضی قرمز',
      notes:['اطلس اولین مهره گردنی است و همراه جمجمه دور زائده دندانی مهره دوم می‌چرخد.',
        'رباط عرضی زائده دندانی را در تماس با قوس قدامی اطلس نگه می‌دارد. نخاع از پشت این رباط می‌گذرد.'],
    },
    osteon:{
      ends:['اتصال','جداسازی'],control:'جداسازی لایه‌ها',image:'برش استئون با رگ‌های خونی در مجرای مرکزی',
      notes:['رگ‌های خونی و رشته‌های عصبی از مجرای مرکزی هاورس در استئون می‌گذرند.',
        'لایه‌های هم‌مرکز استخوان به نام لاملا دور مجرا قرار دارند. استئوسیت‌ها در فضاهای کوچک میان این لایه‌ها جای دارند.'],
    },
    elbow:{
      ends:['باز شدن','خم شدن'],control:'زاویه خم شدن آرنج',image:'نمای جانبی آرنج با زند زبرین به رنگ آبی',
      notes:['هنگام باز شدن آرنج زائده اولکرانون در حفره پشت استخوان بازو قرار می‌گیرد.',
        'زند زیرین دور قرقره استخوان بازو می‌چرخد. زند زبرین آبی‌رنگ همراه آن حرکت می‌کند.'],
    },
    pupil:{
      ends:['تاریک','روشن'],control:'شدت نور',image:'نمای روبه‌روی عنبیه و مردمک',
      notes:['در نور کم رشته‌های شعاعی عضله گشادکننده منقبض می‌شوند. مردمک گشاد می‌شود تا نور بیشتری وارد شود.',
        'در نور زیاد رشته‌های حلقوی عضله تنگ‌کننده عنبیه منقبض می‌شوند. مردمک تنگ می‌شود تا نور کمتری وارد شود.'],
    },
    error:'مدل بارگذاری نشد.',retry:'تلاش دوباره',unsupported:'این مدل به WebGL 2 نیاز دارد.',
  },
  ru:{
    shoulder:{
      ends:['рука внизу','в сторону'],control:'Отведение руки',image:'Головка плечевой кости в суставной впадине лопатки',
      notes:['Круглая головка плечевой кости прилегает к неглубокой суставной впадине лопатки.',
        'При отведении руки плечевая кость движется в суставе. Лопатка тоже поворачивается, направляя впадину вверх.'],
    },
    hip:{
      ends:['стоя','сгибание'],control:'Сгибание бедра',image:'Вид сбоку на тазобедренный сустав и верхнюю часть бедренной кости',
      notes:['Глубокая вертлужная впадина охватывает головку бедренной кости.',
        'Когда бедро поднимается вперед, головка бедренной кости поворачивается внутри впадины.'],
    },
    atlas:{
      ends:['влево','вправо'],control:'Поворот атланта',image:'Атлант и зуб осевого позвонка сверху. Поперечная связка выделена красным.',
      notes:['Атлант, первый шейный позвонок, вращается вместе с черепом вокруг зуба второго позвонка.',
        'Поперечная связка удерживает зуб у передней дуги атланта. Позади связки проходит спинной мозг.'],
    },
    osteon:{
      ends:['собрать','раздвинуть'],control:'Разделение пластинок',image:'Разрез остеона с сосудами в центральном канале',
      notes:['В центре остеона проходит гаверсов канал. В нем лежат кровеносные сосуды и нервные волокна.',
        'Костные пластинки окружают канал концентрическими слоями. В маленьких полостях между ними лежат остеоциты.'],
    },
    elbow:{
      ends:['разгибание','сгибание'],control:'Угол сгибания локтя',
      image:'Локтевой сустав сбоку. Лучевая кость выделена синим.',
      notes:['При разгибании локтевой отросток входит в ямку на задней стороне плечевой кости.',
        'Локтевая кость движется вокруг блока плечевой кости. Лучевая кость (синяя) следует за ней.'],
    },
    pupil:{
      ends:['сумерки','яркий свет'],control:'Освещенность',image:'Радужка и зрачок спереди',
      notes:['В сумерках радиальные волокна расширителя зрачка сокращаются. В глаз попадает больше света.',
        'На свету кольцевая мышца радужки сокращается. Зрачок сужается и пропускает меньше света.'],
    },
    error:'Не удалось загрузить модель.',retry:'Повторить',unsupported:'Для модели нужен WebGL 2.',
  },
  en:{
    shoulder:{
      ends:['arm down','arm out'],control:'Arm abduction',image:'Humeral head in the glenoid cavity of the scapula',
      notes:['The round head of the humerus rests against the shallow glenoid cavity of the scapula.',
        'As the arm lifts sideways, the humerus moves in the socket. The scapula also rotates to face the socket upward.'],
    },
    hip:{
      ends:['standing','flexion'],control:'Hip flexion',image:'Side view of the hip joint and upper femur',
      notes:['The acetabulum is a deep socket that cups the head of the femur.',
        'As the thigh lifts forward, the femoral head turns inside the acetabulum.'],
    },
    atlas:{
      ends:['left','right'],control:'Atlas rotation',image:'Atlas and dens viewed from above, with the transverse ligament in red',
      notes:['The atlas, the first cervical vertebra, turns with the skull around the dens of the second vertebra.',
        'The transverse ligament holds the dens against the anterior arch of the atlas. The spinal cord runs behind the ligament.'],
    },
    osteon:{
      ends:['assemble','separate'],control:'Layer separation',image:'Cutaway of an osteon with blood vessels in the central canal',
      notes:['The central Haversian canal carries blood vessels and nerve fibers through the osteon.',
        'Concentric layers of bone called lamellae surround the canal. Osteocytes occupy small spaces between them.'],
    },
    elbow:{
      ends:['extension','flexion'],control:'Elbow flexion angle',
      image:'Side view of the elbow with the radius in blue',
      notes:['As the elbow straightens, the olecranon fits into a hollow at the back of the humerus.',
        'The ulna pivots around the trochlea of the humerus. The radius (blue) moves with it.'],
    },
    pupil:{
      ends:['dim','bright'],control:'Light intensity',image:'Front view of the iris and pupil',
      notes:['In dim light, the radial fibers of the dilator contract. The pupil widens to let in more light.',
        'In bright light, the circular sphincter of the iris contracts. The pupil narrows to let in less light.'],
    },
    error:'Could not load the model.',retry:'Retry',unsupported:'This model requires WebGL 2.',
  },
  fr:{
    shoulder:{
      ends:['bras baissé','bras levé'],control:'Abduction du bras',image:'Tête humérale dans la cavité glénoïdale de la scapula',
      notes:['La tête arrondie de l’humérus repose dans la cavité glénoïdale peu profonde de la scapula.',
        'Quand le bras s’écarte du corps, l’humérus bouge dans la cavité. La scapula pivote et oriente la cavité vers le haut.'],
    },
    hip:{
      ends:['debout','flexion'],control:'Flexion de la hanche',image:'Vue latérale de la hanche et du haut du fémur',
      notes:['L’acétabulum est une cavité profonde qui entoure la tête du fémur.',
        'Quand la cuisse se lève vers l’avant, la tête du fémur tourne dans l’acétabulum.'],
    },
    atlas:{
      ends:['gauche','droite'],control:'Rotation de l’atlas',image:'Atlas et dent de l’axis vus de dessus, ligament transverse en rouge',
      notes:['L’atlas, première vertèbre cervicale, tourne avec le crâne autour de la dent de l’axis.',
        'Le ligament transverse maintient la dent contre l’arc antérieur de l’atlas. La moelle épinière passe derrière ce ligament.'],
    },
    osteon:{
      ends:['réunir','séparer'],control:'Écart entre les lamelles',image:'Coupe d’un ostéon avec les vaisseaux du canal central',
      notes:['Le canal de Havers traverse le centre de l’ostéon. Il contient des vaisseaux sanguins et des fibres nerveuses.',
        'Des lamelles osseuses concentriques entourent le canal. Les ostéocytes occupent de petites lacunes entre les lamelles.'],
    },
    elbow:{
      ends:['extension','flexion'],control:'Angle de flexion du coude',
      image:'Coude de profil, radius en bleu',
      notes:['En extension, l’olécrâne se loge dans une fosse à l’arrière de l’humérus.',
        'L’ulna pivote autour de la trochlée de l’humérus. Le radius (en bleu) suit le mouvement.'],
    },
    pupil:{
      ends:['pénombre','pleine lumière'],control:'Intensité lumineuse',image:'Iris et pupille de face',
      notes:['Dans la pénombre, les fibres radiales du dilatateur se contractent. La pupille se dilate et laisse entrer plus de lumière.',
        'En pleine lumière, le sphincter circulaire de l’iris se contracte. La pupille se rétrécit et laisse entrer moins de lumière.'],
    },
    error:'Impossible de charger le modèle.',retry:'Réessayer',unsupported:'Ce modèle nécessite WebGL 2.',
  },
  ar:{
    shoulder:{
      ends:['خفض','تبعيد'],control:'تبعيد الذراع',image:'رأس العضد في التجويف الحقاني للوح الكتف',
      notes:['يستقر رأس العضد المستدير في التجويف الحقاني الضحل للوح الكتف.',
        'عند رفع الذراع جانبا يتحرك العضد في التجويف ويدور لوح الكتف ليوجه التجويف إلى أعلى.'],
    },
    hip:{
      ends:['وقوف','ثني'],control:'ثني الورك',image:'منظر جانبي لمفصل الورك وأعلى عظم الفخذ',
      notes:['الحُق تجويف عميق يحيط برأس عظم الفخذ.',
        'عندما يرتفع الفخذ إلى الأمام يدور رأس عظم الفخذ داخل الحُق.'],
    },
    atlas:{
      ends:['يسار','يمين'],control:'دوران الأطلس',image:'الأطلس وسن المحور من الأعلى والرباط المستعرض بالأحمر',
      notes:['تدور الفقرة العنقية الأولى، وهي الأطلس، مع الجمجمة حول سن الفقرة الثانية.',
        'يثبت الرباط المستعرض السن عند القوس الأمامي للأطلس. ويمر الحبل الشوكي خلف الرباط.'],
    },
    osteon:{
      ends:['جمع','فصل'],control:'تباعد الصفائح',image:'مقطع في الوحدة العظمية يظهر الأوعية في القناة المركزية',
      notes:['تمر قناة هافرس في مركز الوحدة العظمية وتحتوي على أوعية دموية وألياف عصبية.',
        'تحيط بالقناة صفائح عظمية متحدة المركز. وتقع الخلايا العظمية في فجوات صغيرة بينها.'],
    },
    elbow:{
      ends:['بسط','ثني'],control:'زاوية ثني المرفق',image:'منظر جانبي للمرفق تظهر فيه الكعبرة باللون الأزرق',
      notes:['عند بسط المرفق يدخل الناتئ المرفقي في حفرة على السطح الخلفي لعظم العضد.',
        'يدور الزند حول بكرة عظم العضد وتتحرك معه الكعبرة المميزة باللون الأزرق.'],
    },
    pupil:{
      ends:['ضوء خافت','ضوء ساطع'],control:'شدة الضوء',image:'منظر أمامي للقزحية والحدقة',
      notes:['في الضوء الخافت تنقبض الألياف الشعاعية للعضلة الموسعة للحدقة فتتسع الحدقة ويدخل ضوء أكثر.',
        'في الضوء الساطع تنقبض العضلة الدائرية للقزحية فتضيق الحدقة ويدخل ضوء أقل.'],
    },
    error:'تعذر تحميل النموذج.',retry:'إعادة المحاولة',unsupported:'يتطلب النموذج WebGL 2.',
  },
}

export const maxFlexion=125
export function pupilRadius(light){
  // Relative to an iris radius of 100. This is a schematic scale, not a lux conversion.
  return 60-43*light/100
}

export const modelScales={
  elbow:{max:maxFlexion,initial:86,threshold:15},
  shoulder:{max:90,initial:52,threshold:35},
  hip:{max:90,initial:45,threshold:40},
  atlas:{max:70,initial:35,threshold:35,offset:35},
  osteon:{max:100,initial:65,threshold:40},
  pupil:{max:100,initial:68,threshold:50},
}
