"""Curated adhkar index. No religious text is typed here: every entry points at a source record.
('H', order[, start, end])  Hisn al-Muslim entry by order in the hadith package
('C', collection, number, start, end)  hadith text cut between two phrases (diacritics ignored)
('Q', [(surah, from, to), ...])  Quran verses
Fields: source, count, takhrij(ar), grade key, optional english meaning (when the package has none), optional note(ar,fr,en)
"""
S='sahih'; HS='hasan'; Q='quran'
B,M,N,D,T,I=1,2,3,10,30,38
AFTER_FM=('بعد المغرب والفجر','après Maghrib et Fajr','after Maghrib and Fajr')
MAP={
'wake':[
 (('H',1),1,'رواه البخاري (6312) ومسلم (2711)',S),
 (('H',3),1,'رواه الترمذي (3401)، وحسّنه الألباني في صحيح الترمذي',HS),
 (('H',2),1,'رواه البخاري (1154) بنحوه، وهذا اللفظ لابن ماجه (3878)',S),
],
'sleep':[
 (('Q',[(112,1,4),(113,1,5),(114,1,6)]),3,'رواه البخاري (5017): يجمع كفيه وينفث فيهما ويقرأ ثم يمسح ما استطاع من جسده',S),
 (('Q',[(2,255,255)]),1,'رواه البخاري (2311) معلّقاً مجزوماً به',S),
 (('Q',[(2,285,286)]),1,'رواه البخاري (5009) ومسلم (807)',S),
 (('C',B,6320,'باسمك رب وضعت','الصالحين'),1,'رواه البخاري (6320) ومسلم (2714)',S,'In Your name, my Lord, I lay down my side, and by You I raise it. If You take my soul, have mercy on it, and if You send it back, protect it with that by which You protect Your righteous servants.'),
 (('C',M,'2712','اللهم خلقت نفسي','العافيه'),1,'رواه مسلم (2712)',S,'O Allah, You created my soul and You take it back. To You belong its death and its life. If You give it life, protect it, and if You cause it to die, forgive it. O Allah, I ask You for well-being.'),
 (('H',106),1,'رواه البخاري (6324) ومسلم (2711)',S),
 (('H',105),3,'رواه أبو داود (5045)، وصححه الألباني',S),
 (('H',107),1,'رواه البخاري (3705) ومسلم (2727)',S),
 (('H',109),1,'رواه مسلم (2715)',S),
 (('H',112),1,'رواه البخاري (247) ومسلم (2710)',S,None,('اجعلها آخر ما تقول','à dire en dernier','make these your last words before sleep')),
 (('H',114),1,'رواه أبو داود (3893) والترمذي (3528)، وحسّنه الألباني',HS,None,('عند الفزع في النوم','en cas de frayeur la nuit','when frightened at night')),
],
'afterPrayer':[
 (('H',66),1,'رواه مسلم (591)',S,None,('أستغفر الله: ثلاثاً','Astaghfirullah : 3 fois','say "Astaghfirullah" three times')),
 (('H',67),1,'رواه البخاري (844) ومسلم (593)',S),
 (('H',68),1,'رواه مسلم (594)',S),
 (('H',69),33,'رواه مسلم (597)',S,None,('التسبيح والتحميد والتكبير 33 مرة، ثم التهليل مرة تمام المئة','33 fois chacune, puis le tahlil une fois','33 times each, then the tahlil once to complete one hundred')),
 (('Q',[(2,255,255)]),1,'رواه النسائي في عمل اليوم والليلة (100)، وصححه الألباني',S),
 (('Q',[(112,1,4),(113,1,5),(114,1,6)]),1,'رواه أبو داود (1523)، وصححه الألباني',S,None,('ثلاث مرات بعد المغرب والفجر','trois fois après Maghrib et Fajr','three times after Maghrib and Fajr')),
 (('H',72),10,'رواه الترمذي (3474) وأحمد، وانظر زاد المعاد 1/300',HS,None,AFTER_FM),
 (('C',I,925,'اللهم اني اسالك علما','متقبلا'),1,'رواه ابن ماجه (925)، وصححه الألباني',S,'O Allah, I ask You for beneficial knowledge, good provision, and accepted deeds.',('بعد صلاة الفجر','après la prière du Fajr','after the Fajr prayer')),
],
'home':[
 (('H',16),1,'رواه أبو داود (5095) والترمذي (3426)، وصححه الألباني',S,None,('عند الخروج','en sortant','when leaving')),
 (('H',17),1,'رواه أبو داود (5094) والترمذي (3427) والنسائي وابن ماجه، وصححه الألباني',S,None,('عند الخروج','en sortant','when leaving')),
 (('H',18),1,'رواه أبو داود (5096)، وحسّن إسناده ابن باز في تحفة الأخيار، وفيه كلام لأهل العلم',HS,None,('عند الدخول ثم يسلّم على أهله','en entrant, puis saluer sa famille','when entering, then greet your family')),
],
'mosque':[
 (('C',B,6316,'اللهم اجعل في قلبي','لي نورا'),1,'رواه البخاري (6316) ومسلم (763)',S,'O Allah, place light in my heart, light in my sight, light in my hearing, light on my right, light on my left, light above me, light beneath me, light before me, light behind me, and grant me light.',('عند الذهاب إلى المسجد','en allant à la mosquée','on the way to the mosque')),
 (('H',20),1,'رواه أبو داود (466) وأصله في مسلم (713)، وصححه الألباني',S,None,('عند الدخول','en entrant','when entering')),
 (('H',21),1,'رواه مسلم (713) وابن ماجه (773)، وصححه الألباني',S,None,('عند الخروج','en sortant','when leaving')),
],
'travel':[
 (('H',208),1,'رواه مسلم (1342)',S,None,('دعاء السفر','au départ','when setting out')),
 (('H',209),1,'رواه الحاكم وصححه ووافقه الذهبي 2/100، وابن السني (524)، وحسّنه الحافظ',HS,None,('عند دخول بلدة','en entrant dans une ville','when entering a town')),
 (('H',212),1,'رواه أحمد 2/403 وابن ماجه (2825)، وصححه الألباني',S,None,('دعاء المسافر للمقيم','le voyageur à celui qui reste','the traveller to the one staying')),
 (('H',213),1,'رواه أحمد 2/7 والترمذي (3443)، وصححه الألباني',S,None,('دعاء المقيم للمسافر','celui qui reste au voyageur','the resident to the traveller')),
 (('H',214),1,'رواه الترمذي (3444)، وقال الألباني: حسن صحيح',HS),
 (('H',216),1,'رواه مسلم (2718)',S,None,('عند السَّحَر في السفر','à l\'aube en voyage','at dawn while travelling')),
 (('C',M,'2708 a','اعوذ بكلمات','خلق'),1,'رواه مسلم (2708)',S,'I seek refuge in the perfect words of Allah from the evil of what He has created.',('عند النزول في مكان','en s\'arrêtant quelque part','when stopping at a place')),
 (('C',M,'1344 a','لا اله الا الله وحده','الاحزاب وحده'),1,'رواه البخاري (1797) ومسلم (1344)',S,'None has the right to be worshipped but Allah alone, with no partner. His is the dominion and His is the praise, and He has power over all things. Returning, repenting, worshipping, prostrating, praising our Lord. Allah fulfilled His promise, aided His servant, and alone defeated the confederates.',('عند الرجوع من السفر','au retour','when returning')),
],
'rizq':[
 (('Q',[(71,10,12)]),1,'سورة نوح: 10-12',Q,None,('الاستغفار سبب للرزق','le pardon, cause de subsistance','seeking forgiveness is a cause of provision')),
 (('Q',[(65,2,3)]),1,'سورة الطلاق: 2-3',Q),
 (('Q',[(28,24,24)]),1,'سورة القصص: 24 – دعاء موسى عليه السلام',Q),
 (('C',I,925,'اللهم اني اسالك علما','متقبلا'),1,'رواه ابن ماجه (925)، وصححه الألباني',S,'O Allah, I ask You for beneficial knowledge, good provision, and accepted deeds.'),
 (('C',T,3563,'اللهم اكفني','سواك'),1,'رواه الترمذي (3563)، وحسّنه الألباني',HS,'O Allah, suffice me with what You have made lawful over what You have forbidden, and make me independent, by Your favour, of all besides You.',('لقضاء الدين','pour régler ses dettes','for settling debt')),
 (('C',B,6369,'اللهم اني اعوذ','الرجال'),1,'رواه البخاري (6369)',S,'O Allah, I seek refuge in You from anxiety and grief, incapacity and laziness, cowardice and miserliness, the burden of debt and being overpowered by men.'),
 (('C',M,'2697 a','اللهم اغفر لي','وارزقني'),1,'رواه مسلم (2697)',S,'O Allah, forgive me, have mercy on me, guide me, and provide for me.'),
],
'healing':[
 (('C',B,5743,'اللهم رب الناس','سقما'),1,'رواه البخاري (5743) ومسلم (2191)',S,'O Allah, Lord of mankind, remove the harm. Heal him, for You are the Healer; there is no healing but Yours, a healing that leaves no illness.'),
 (('H',148),1,'رواه البخاري (5656)',S,None,('عند زيارة المريض','en visitant un malade','when visiting the sick')),
 (('H',149),7,'رواه أبو داود (3106) والترمذي (2083)، وصححه الألباني',S),
 (('C',M,2202,'اعوذ بالله وقدرته','واحاذر'),7,'رواه مسلم (2202)',S,'I seek refuge in Allah and His power from the evil of what I feel and fear.',('ضع يدك على موضع الألم وقل «باسم الله» ثلاثاً ثم هذا سبعاً','main sur la douleur, « Bismillah » 3 fois, puis ceci 7 fois','hand on the pain, say "Bismillah" three times, then this seven times')),
 (('C',M,2186,'باسم الله ارقيك','ارقيك#last'),1,'رواه مسلم (2186)',S,'In the name of Allah I perform ruqyah for you, from everything that harms you, from the evil of every soul or envious eye. Allah heals you. In the name of Allah I perform ruqyah for you.'),
 (('Q',[(21,83,83)]),1,'سورة الأنبياء: 83 – دعاء أيوب عليه السلام',Q),
 (('Q',[(26,78,80)]),1,'سورة الشعراء: 78-80',Q),
],
'distress':[
 (('H',121),1,'رواه أحمد 1/391، وصححه الألباني في السلسلة الصحيحة (199)',S),
 (('C',B,6346,'لا اله الا الله العظيم الحليم','العرش الكريم'),1,'رواه البخاري (6346) ومسلم (2730)',S,'None has the right to be worshipped but Allah, the Magnificent, the Forbearing. None has the right to be worshipped but Allah, Lord of the magnificent Throne. None has the right to be worshipped but Allah, Lord of the heavens, Lord of the earth and Lord of the noble Throne.'),
 (('C',D,5090,'اللهم رحمتك','انت'),1,'رواه أبو داود (5090)، وحسّنه الألباني',HS,'O Allah, it is Your mercy that I hope for, so do not leave me to myself even for the blink of an eye, and set right all my affairs. None has the right to be worshipped but You.'),
 (('Q',[(21,87,87)]),1,'سورة الأنبياء: 87، والترمذي (3505)، وصححه الألباني',Q,None,('دعاء يونس عليه السلام','l\'invocation de Yunus','the supplication of Yunus')),
 (('H',126),1,'رواه أبو داود (1525) وابن ماجه (3882)، وصححه الألباني',S),
 (('C',B,6369,'اللهم اني اعوذ','الرجال'),1,'رواه البخاري (6369)',S,'O Allah, I seek refuge in You from anxiety and grief, incapacity and laziness, cowardice and miserliness, the burden of debt and being overpowered by men.'),
 (('H',140),1,'رواه ابن حبان (2427 موارد) وابن السني (351)، وصححه الحافظ ابن حجر',S,None,('عند صعوبة أمر','devant une difficulté','when a matter becomes difficult')),
],
'quranic':[ (('Q',[r]),1,None,Q) for r in [(2,201,201),(2,250,250),(2,286,286),(3,8,8),(3,38,38),(3,147,147),(7,23,23),(7,126,126),(10,85,86),(14,40,41),(17,24,24),(17,80,80),(18,10,10),(20,25,28),(20,114,114),(23,97,98),(23,118,118),(25,65,65),(25,74,74),(26,83,85),(27,19,19),(46,15,15),(59,10,10),(60,4,5),(66,8,8),(71,28,28)]],
'prophetic':[
 (('C',B,6389,'ربنا اتنا','النار'),1,'رواه البخاري (6389) ومسلم (2690)',S,'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.'),
 (('C',M,2720,'اللهم اصلح لي ديني','كل شر'),1,'رواه مسلم (2720)',S,'O Allah, set right my religion, which is the safeguard of my affairs; set right my worldly life, in which is my livelihood; set right my Hereafter, to which is my return; make life an increase for me in every good, and death a relief from every evil.'),
 (('C',M,'2721 a','اللهم اني اسالك الهدي','والغني'),1,'رواه مسلم (2721)',S,'O Allah, I ask You for guidance, piety, chastity and self-sufficiency.'),
 (('C',M,2722,'اللهم ات نفسي','يستجاب لها'),1,'رواه مسلم (2722)',S,'O Allah, grant my soul its piety and purify it; You are the best to purify it, You are its Guardian and Protector. O Allah, I seek refuge in You from knowledge that does not benefit, a heart that is not humble, a soul that is never satisfied, and a supplication that is not answered.'),
 (('C',M,2739,'اللهم اني اعوذ','سخطك'),1,'رواه مسلم (2739)',S,'O Allah, I seek refuge in You from the loss of Your favour, the withdrawal of Your protection, the suddenness of Your vengeance, and all Your displeasure.'),
 (('C',M,'2716 a','اللهم اني اعوذ','اعمل'),1,'رواه مسلم (2716)',S,'O Allah, I seek refuge in You from the evil of what I have done and the evil of what I have not done.'),
 (('C',B,834,'اللهم اني ظلمت','الرحيم'),1,'رواه البخاري (834) ومسلم (2705)',S,'O Allah, I have greatly wronged myself, and none forgives sins but You. Grant me forgiveness from Yourself and have mercy on me. You are the Forgiving, the Merciful.'),
 (('C',T,2140,'يا مقلب القلوب','دينك'),1,'رواه الترمذي (2140)، وصححه الألباني',S,'O Turner of hearts, keep my heart firm upon Your religion.'),
 (('C',B,6406,'سبحان الله العظيم','وبحمده'),1,'رواه البخاري (6406) ومسلم (2694)',S,'Glory be to Allah the Magnificent; glory be to Allah and His is the praise.'),
],
'ramadan':[
 (('C',T,3451,'اللهم اهلله','الله'),1,'رواه الترمذي (3451)، وصححه الألباني',S,'O Allah, let this crescent rise over us with blessing, faith, safety and Islam. My Lord and your Lord is Allah.',('عند رؤية الهلال','en voyant le croissant','upon sighting the crescent')),
 (('C',D,2357,'ذهب الظما','الله'),1,'رواه أبو داود (2357)، وحسّنه الألباني',HS,'The thirst is gone, the veins are moistened, and the reward is confirmed, if Allah wills.',('عند الإفطار','à la rupture du jeûne','when breaking the fast')),
 (('H',178),1,'رواه ابن ماجه (1753) من دعاء عبد الله بن عمرو، وحسّنه الحافظ ابن حجر',HS,None,('عند الإفطار','à la rupture du jeûne','when breaking the fast')),
 (('H',185),1,'رواه أبو داود (3854)، وصححه الألباني',S,None,('إذا أفطر عند قوم','quand on rompt le jeûne chez autrui','when breaking the fast at someone\'s home')),
 (('H',187),1,'رواه البخاري (1894) ومسلم (1151)',S,None,('إذا سابّه أحد وهو صائم','si l\'on est insulté en jeûnant','if insulted while fasting')),
 (('C',I,3850,'اللهم انك عفو','عني'),1,'رواه ابن ماجه (3850) والترمذي (3513)، وصححه الألباني',S,'O Allah, You are Pardoning and You love to pardon, so pardon me.',('ليلة القدر','nuit du Destin','Night of Decree')),
 (('C',T,464,'اللهم اهدني','وتعاليت'),1,'رواه الترمذي (464) وأبو داود (1425)، وصححه الألباني',S,'O Allah, guide me among those You have guided, grant me well-being among those You have granted it, take me into Your care among those You have taken, bless me in what You have given, and protect me from the evil of what You have decreed. You decree and none decrees over You; none whom You befriend is humiliated. Blessed are You, our Lord, and Exalted.',('قنوت الوتر','qunut du witr','witr qunut')),
],
'friday':[
 (('C',B,3370,'اللهم صل علي محمد','مجيد#last'),1,'رواه البخاري (3370) ومسلم (406)',S,'O Allah, send prayers upon Muhammad and the family of Muhammad as You sent prayers upon Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious. O Allah, bless Muhammad and the family of Muhammad as You blessed Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious.',('أكثر من الصلاة على النبي ﷺ يوم الجمعة (أبو داود 1047، وصححه الألباني)','multiplier la prière sur le Prophète ﷺ le vendredi (Abu Dawud 1047)','send abundant prayers upon the Prophet ﷺ on Friday (Abu Dawud 1047)')),
 (('C',B,935,'فيه ساعه','اياه'),1,'رواه البخاري (935) ومسلم (852)',S,'On it there is an hour in which no Muslim servant, standing in prayer and asking Allah for something, coincides with it but that Allah gives it to him.',('تحرَّ ساعة الإجابة وأكثر من الدعاء','rechercher l\'heure d\'exaucement','seek the hour of response')),
 (('Q',[(62,9,10)]),1,'سورة الجمعة: 9-10',Q),
 (('Q',[(18,1,10)]),1,'قراءة سورة الكهف يوم الجمعة: رواه الحاكم 2/368 والبيهقي، وصححه الألباني في صحيح الجامع (6470)',S,None,('من سنن الجمعة قراءة سورة الكهف كاملة؛ هذه أوائلها','lire toute la sourate Al-Kahf ; en voici le début','recite all of Surah Al-Kahf; this is its opening')),
],
}
# Corrections of evident typing slips in the packaged Hisn text (letter/vowel slips only).
FIX={18:[('تَوَكّلْن','تَوَكَّلْنا')],16:[],
17:[('أَُظْلَم','أُظْلَم')],209:[('أللّهُمَّ','اللّهُمَّ')],214:[('وَغَفَرَذَنْبَكَ','وَغَفَرَ ذَنْبَكَ')]}

# Entries whose trailing parenthetical is an instruction (moved to count/note), not part of the dhikr.
STRIP={18,72,149}
