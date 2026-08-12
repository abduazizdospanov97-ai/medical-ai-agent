import { useEffect, useState } from 'react';
import api from '../../api';
import { uz } from '../../utils/symptoms';

/* ── Tarjimalar utils/symptoms.js dan import qilinadi ── */
const _KEEP = {
  anxiety_and_nervousness:                "Tashvish va asabiylik",
  depression:                             "Depressiya",
  shortness_of_breath:                    "Nafas qisishi",
  depressive_or_psychotic_symptoms:       "Depressiv / psixotik alomatlar",
  sharp_chest_pain:                       "O'tkir ko'krak og'rig'i",
  dizziness:                              "Bosh aylanishi",
  insomnia:                               "Uyqusizlik",
  abnormal_involuntary_movements:         "Ixtiyorsiz harakatlar",
  chest_tightness:                        "Ko'krakda siqilish hissi",
  palpitations:                           "Yurak urib ketishi",
  irregular_heartbeat:                    "Yurak urishi noto'g'ri",
  breathing_fast:                         "Tez-tez nafas olish",
  hoarse_voice:                           "Xirillagan ovoz",
  sore_throat:                            "Tomoq og'rig'i",
  difficulty_speaking:                    "Gapirish qiyinligi",
  cough:                                  "Yo'tal",
  nasal_congestion:                       "Burun bitishi",
  throat_swelling:                        "Tomoq shishi",
  diminished_hearing:                     "Eshitish pasayishi",
  difficulty_in_swallowing:               "Yutish qiyinligi",
  skin_swelling:                          "Teri shishi",
  retention_of_urine:                     "Siydik ushlab qolishi",
  leg_pain:                               "Oyoq og'rig'i",
  hip_pain:                               "Son og'rig'i",
  suprapubic_pain:                        "Qov usti og'rig'i",
  blood_in_stool:                         "Axlatda qon",
  lack_of_growth:                         "O'sishning kechikishi",
  symptoms_of_the_scrotum_and_testes:     "Moyak / skrotum alomatlari",
  swelling_of_scrotum:                    "Skrotum shishi",
  pain_in_testicles:                      "Moyak og'rig'i",
  pus_draining_from_ear:                  "Quloqdan yiring chiqishi",
  jaundice:                               "Sariqlik (sariq kasallik)",
  white_discharge_from_eye:               "Ko'zdan oq yiring",
  irritable_infant:                       "Chaqaloqning betoqatligi",
  abusing_alcohol:                        "Spirtli ichimlik iste'moli",
  fainting:                               "Hushdan ketish (bayoh)",
  hostile_behavior:                       "Dushmanlik xulqi",
  drug_abuse:                             "Giyohvand moddalar iste'moli",
  sharp_abdominal_pain:                   "O'tkir qorin og'rig'i",
  feeling_ill:                            "Yomon his qilish (umuman kasal)",
  vomiting:                               "Qayt qilish",
  headache:                               "Bosh og'rig'i",
  nausea:                                 "Ko'ngil aynishi",
  diarrhea:                               "Ich ketish (diareya)",
  vaginal_itching:                        "Qin qichishi",
  painful_urination:                      "Siyish paytida og'riq",
  involuntary_urination:                  "O'z-o'zidan siydik chiqishi",
  pain_during_intercourse:                "Jinsiy aloqa paytida og'riq",
  frequent_urination:                     "Tez-tez siyish",
  lower_abdominal_pain:                   "Pastki qorin og'rig'i",
  vaginal_discharge:                      "Qin oqishi",
  blood_in_urine:                         "Siydikda qon",
  hot_flashes:                            "Issiqlik to'lqinlari",
  intermenstrual_bleeding:                "Hayz oralig'ida qon ketishi",
  hand_or_finger_pain:                    "Qo'l / barmoq og'rig'i",
  wrist_pain:                             "Bilak og'rig'i",
  hand_or_finger_swelling:                "Qo'l / barmoq shishi",
  arm_pain:                               "Qo'l (yelkadan) og'rig'i",
  wrist_swelling:                         "Bilak shishi",
  arm_stiffness_or_tightness:             "Qo'lning tarangligi",
  arm_swelling:                           "Qo'l shishi",
  hand_or_finger_stiffness_or_tightness:  "Barmoq / qo'l qotishi",
  lip_swelling:                           "Lab shishi",
  toothache:                              "Tish og'rig'i",
  abnormal_appearing_skin:                "Teridagi g'ayritabiiy ko'rinish",
  skin_lesion:                            "Teri yarasi / shikastlanishi",
  acne_or_pimples:                        "Akne (guldona) / donalar",
  facial_pain:                            "Yuz og'rig'i",
  mouth_ulcer:                            "Og'iz yarasi (afta)",
  skin_growth:                            "Teridagi o'simta",
  diminished_vision:                      "Ko'rishning pasayishi",
  double_vision:                          "Qo'shib ko'rish",
  symptoms_of_eye:                        "Ko'z alomatlari (umumiy)",
  pain_in_eye:                            "Ko'z og'rig'i",
  abnormal_movement_of_eyelid:            "Ko'z qovoqning noto'g'ri harakati",
  foreign_body_sensation_in_eye:          "Ko'zda begona jism hissi",
  irregular_appearing_scalp:              "Bosh terisi g'ayritabiiy ko'rinishi",
  back_pain:                              "Bel og'rig'i",
  neck_pain:                              "Bo'yin og'rig'i",
  low_back_pain:                          "Pastki bel og'rig'i",
  pain_of_the_anus:                       "Anal og'riq",
  pain_during_pregnancy:                  "Homiladorlikda og'riq",
  pelvic_pain:                            "Tos bo'shlig'i og'rig'i",
  impotence:                              "Jinsiy zaiflik (impotentsiya)",
  vomiting_blood:                         "Qon qayt qilish",
  regurgitation:                          "Oziq-ovqat qaytib kelishi",
  burning_abdominal_pain:                 "Qorinda yonish og'rig'i",
  restlessness:                           "Betoqatlik / joyida tura olmaslik",
  wheezing:                               "Xirillagan nafas (vizing)",
  peripheral_edema:                       "Periferik shish (oyoqlar)",
  neck_mass:                              "Bo'yindagi shish / o'simta",
  ear_pain:                               "Quloq og'rig'i",
  jaw_swelling:                           "Jag' shishi",
  mouth_dryness:                          "Og'iz quruqligi",
  neck_swelling:                          "Bo'yin shishi",
  knee_pain:                              "Tizza og'rig'i",
  foot_or_toe_pain:                       "Oyoq / barmoq og'rig'i",
  ankle_pain:                             "To'piq og'rig'i",
  bones_are_painful:                      "Suyaklar og'rishi",
  elbow_pain:                             "Tirsak og'rig'i",
  knee_swelling:                          "Tizza shishi",
  skin_moles:                             "Teri xollari (mol)",
  weight_gain:                            "Vazn ortishi",
  problems_with_movement:                 "Harakatda muammo",
  knee_stiffness_or_tightness:            "Tizza qotishi",
  leg_swelling:                           "Oyoq shishi",
  foot_or_toe_swelling:                   "Oyoq / barmoq shishi",
  heartburn:                              "Oshqozon kuyishi (izжога)",
  infant_feeding_problem:                 "Chaqaloqni emizishda muammo",
  vaginal_pain:                           "Qin og'rig'i",
  vaginal_redness:                        "Qin qizarishi",
  weakness:                               "Umumiy holsizlik",
  decreased_heart_rate:                   "Yurak urishi sekinlashuvi",
  increased_heart_rate:                   "Yurak urishi tezlashuvi",
  ringing_in_ear:                         "Quloqda shovqin (shang'illash)",
  plugged_feeling_in_ear:                 "Quloq bitmishi hissi",
  itchy_ears:                             "Quloq qichishi",
  frontal_headache:                       "Peshona og'rig'i",
  fluid_in_ear:                           "Quloqda suyuqlik",
  spots_or_clouds_in_vision:              "Ko'rishda dog' / bulutlar",
  eye_redness:                            "Ko'z qizarishi",
  lacrimation:                            "Ko'z yoshi oqishi",
  itchiness_of_eye:                       "Ko'z qichishi",
  blindness:                              "Ko'rmaslik (ko'r bo'lish)",
  eye_burns_or_stings:                    "Ko'z yonishi / achishishi",
  decreased_appetite:                     "Ishtahaning kamayishi",
  excessive_anger:                        "Haddan tashqari g'azab",
  loss_of_sensation:                      "Sezgining yo'qolishi",
  focal_weakness:                         "Mahalliy zaiflik",
  symptoms_of_the_face:                   "Yuz alomatlari (umumiy)",
  disturbance_of_memory:                  "Xotira buzilishi",
  paresthesia:                            "Parestheziya (uvishish, tingling)",
  side_pain:                              "Yon og'rig'i",
  fever:                                  "Harorat ko'tarilishi (isitma)",
  shoulder_pain:                          "Yelka og'rig'i",
  shoulder_stiffness_or_tightness:        "Yelka qotishi",
  ache_all_over:                          "Butun tana og'rishi",
  lower_body_pain:                        "Pastki tana og'rig'i",
  problems_during_pregnancy:              "Homiladorlikda muammolar",
  spotting_or_bleeding_during_pregnancy:  "Homiladorlikda dog' / qon ketish",
  cramps_and_spasms:                      "Qorin to'lqini / spazm",
  upper_abdominal_pain:                   "Yuqori qorin og'rig'i",
  stomach_bloating:                       "Qorin dam bo'lishi (meteorizm)",
  changes_in_stool_appearance:            "Axlat ko'rinishining o'zgarishi",
  unusual_color_or_odor_to_urine:         "Siydik rangi / hidi o'zgarishi",
  kidney_mass:                            "Buyrakda o'simta",
  symptoms_of_prostate:                   "Prostata alomatlari",
  difficulty_breathing:                   "Nafas olish qiyinligi",
  rib_pain:                               "Qovurg'a og'rig'i",
  joint_pain:                             "Bo'g'im og'rig'i",
  hand_or_finger_lump_or_mass:            "Qo'l / barmoqda shish / g'o'la",
  chills:                                 "Titroq (qaltirash)",
  groin_pain:                             "Qov / chov og'rig'i",
  fatigue:                                "Charchoq / holdan toyish",
  "regurgitation.1":                      "Oziq-ovqat qaytib kelishi (2)",
  symptoms_of_the_kidneys:               "Buyrak alomatlari (umumiy)",
  melena:                                 "Qora axlat (melena)",
  coughing_up_sputum:                     "Yo'talda balg'am",
  seizures:                               "Talvasalar / qo'zg'alishlar",
  delusions_or_hallucinations:            "Glyutsinatsiya / aldanishlar",
  excessive_urination_at_night:           "Kechasi ko'p siyish (nokturiya)",
  bleeding_from_eye:                      "Ko'zdan qon ketishi",
  rectal_bleeding:                        "To'g'ri ichakdan qon ketishi",
  constipation:                           "Ich qotishi",
  temper_problems:                        "Kayfiyat / fe'l-atvor muammolari",
  coryza:                                 "Burun oqishi (rinit)",
  hemoptysis:                             "Yo'talda qon (hemoptiz)",
  allergic_reaction:                      "Allergik reaksiya",
  congestion_in_chest:                    "Ko'krakda tiqilinch",
  sleepiness:                             "Uxlagisi kelish / uyquchanlik",
  apnea:                                  "Nafas to'xtashi (apnea)",
  abnormal_breathing_sounds:              "Nafas ovozining buzilishi",
  blood_clots_during_menstrual_periods:   "Hayzda qon laxtaklari",
  pulling_at_ears:                        "Quloqni tortish (chaqaloq)",
  gum_pain:                               "Milklar og'rig'i",
  redness_in_ear:                         "Quloq qizarishi",
  fluid_retention:                        "Suyuqlik ushlab qolishi (shishlar)",
  flu_like_syndrome:                      "Gripp-benzar sindrom",
  sinus_congestion:                       "Sinus bitishi",
  painful_sinuses:                        "Sinuslar og'rig'i",
  fears_and_phobias:                      "Qo'rquvlar va fobiyalar",
  recent_pregnancy:                       "So'nggi homiladorlik",
  uterine_contractions:                   "Bachadon qisqarishlari",
  burning_chest_pain:                     "Ko'krakda yonish og'rig'i",
  back_cramps_or_spasms:                  "Bel to'lqinlari / spazmlar",
  back_mass_or_lump:                      "Belda shish / g'o'la",
  nosebleed:                              "Burun qon ketishi (epistaksis)",
  long_menstrual_periods:                 "Uzoq davom etadigan hayz",
  heavy_menstrual_flow:                   "Ko'p hayz qoni",
  unpredictable_menstruation:             "Hayz noto'g'ri kelishi",
  painful_menstruation:                   "Og'riqli hayz (dismenoreya)",
  infertility:                            "Bepushtlik",
  frequent_menstruation:                  "Tez-tez hayz",
  sweating:                               "Ter chiqishi",
  mass_on_eyelid:                         "Ko'z qovoqda shish / o'simta",
  swollen_eye:                            "Ko'z shishi",
  eyelid_swelling:                        "Ko'z qovoq shishi",
  eyelid_lesion_or_rash:                  "Ko'z qovoqda toshma / shikast",
  symptoms_of_bladder:                    "Qovuq alomatlari (umumiy)",
  irregular_appearing_nails:              "Tirnoqlarning g'ayritabiiy ko'rinishi",
  itching_of_skin:                        "Teri qichishi",
  hurts_to_breath:                        "Nafas olishda og'riq",
  "skin_dryness,_peeling,_scaliness,_or_roughness": "Teri quruqligi / po'st tashlashi",
  skin_irritation:                        "Teri ta'sirlanganligi",
  itchy_scalp:                            "Bosh teri qichishi",
  warts:                                  "So'gallar (bородавки)",
  skin_rash:                              "Teri toshmasi",
  mass_or_swelling_around_the_anus:       "Anal atrofida shish / o'simta",
  ankle_swelling:                         "To'piq shishi",
  elbow_swelling:                         "Tirsak shishi",
  bleeding_from_ear:                      "Quloqdan qon ketishi",
  hand_or_finger_weakness:               "Qo'l / barmoq zaiflik",
  low_self_esteem:                        "O'z-o'zini past baholash",
  itching_of_the_anus:                    "Anal qichishi",
  swollen_or_red_tonsils:                 "Bodomcha bezlar shishi / qizarishi",
  hip_stiffness_or_tightness:             "Son / tos bo'g'imi qotishi",
  mouth_pain:                             "Og'iz og'rig'i",
  arm_weakness:                           "Qo'l zaiflik",
  obsessions_and_compulsions:             "Obsessiya / majburiy harakatlar",
  antisocial_behavior:                    "Antisosial xulq-atvor",
  sneezing:                               "Aksirish",
  leg_weakness:                           "Oyoq zaiflik",
  hysterical_behavior:                    "Gisterik xulq-atvor",
  arm_lump_or_mass:                       "Qo'lda shish / g'o'la",
  bleeding_gums:                          "Milklarning qon ketishi",
  pain_in_gums:                           "Milklar og'rig'i",
  diaper_rash:                            "Chaqaloq bezgak toshmasi",
  hesitancy:                              "Siyishni boshlashda qiyinlik",
  back_stiffness_or_tightness:            "Bel / orqa qotishi",
  low_urine_output:                       "Siydik kamayishi (oliguriya)",
  // Differential features (dx_)
  dx_lung_copd:           "YOAM belgisi",
  dx_lung_bronchitis:     "Bronxit belgisi",
  dx_lung_asthma:         "Astma belgisi",
  dx_lung_bronchospasm:   "Bronxospazm belgisi",
  dx_lung_pneumonia:      "Pnevmoniya belgisi",
  dx_psych_schizo:        "Shizofreniya belgisi",
  dx_psych_depression:    "Depressiya belgisi",
  dx_psych_personality:   "Shaxsiyat buzilishi belgisi",
  dx_psych_marijuana:     "Narkotik ta'sir belgisi",
  dx_psych_insomnia_clean:"Uyqusizlik belgisi",
  dx_spine_herniated:     "Grija belgisi",
  dx_spine_no_legweak_neuro: "Umurtqa nevrologiya belgisi",
};


/* ── KATEGORIYALAR ─────────────────────────────────────────────── */
const CATEGORIES = [
  {
    id: 'Barchasi', label: 'Barchasi', icon: '⚕️',
    color: 'blue', keys: [],
  },
  {
    id: 'Umumiy', label: 'Umumiy', icon: '🌡️',
    color: 'orange',
    keys: ['fatigue','weakness','fever','chills','sweating','weight_gain','ache_all_over',
           'feeling_ill','hot_flashes','fluid_retention','flu_like_syndrome'],
  },
  {
    id: 'Bosh & Miya', label: 'Bosh & Miya', icon: '🧠',
    color: 'purple',
    keys: ['headache','dizziness','fainting','seizures','disturbance_of_memory',
           'abnormal_involuntary_movements','problems_with_movement','focal_weakness',
           'loss_of_sensation','paresthesia','restlessness','frontal_headache'],
  },
  {
    id: 'Ruhiy', label: 'Ruhiy', icon: '😟',
    color: 'violet',
    keys: ['anxiety_and_nervousness','depression','depressive_or_psychotic_symptoms',
           'insomnia','delusions_or_hallucinations','hostile_behavior','fears_and_phobias',
           'obsessions_and_compulsions','low_self_esteem','antisocial_behavior',
           'hysterical_behavior','temper_problems','excessive_anger','drug_abuse',
           'abusing_alcohol'],
  },
  {
    id: 'Ko\'z & Quloq', label: "Ko'z & Quloq", icon: '👁️',
    color: 'teal',
    keys: ['diminished_vision','double_vision','pain_in_eye','eye_redness','lacrimation',
           'itchiness_of_eye','blindness','eye_burns_or_stings','spots_or_clouds_in_vision',
           'bleeding_from_eye','swollen_eye','eyelid_swelling','eyelid_lesion_or_rash',
           'mass_on_eyelid','white_discharge_from_eye','symptoms_of_eye',
           'ear_pain','ringing_in_ear','plugged_feeling_in_ear','diminished_hearing',
           'fluid_in_ear','redness_in_ear','pus_draining_from_ear','bleeding_from_ear'],
  },
  {
    id: 'Burun & Tomoq', label: 'Burun & Tomoq', icon: '👃',
    color: 'sky',
    keys: ['nasal_congestion','sore_throat','throat_swelling','hoarse_voice',
           'difficulty_in_swallowing','difficulty_speaking','mouth_ulcer','mouth_dryness',
           'toothache','bleeding_gums','pain_in_gums','mouth_pain','coryza',
           'nosebleed','sinus_congestion','painful_sinuses','sneezing','neck_mass',
           'neck_swelling','lip_swelling','jaw_swelling','swollen_or_red_tonsils'],
  },
  {
    id: 'Nafas', label: 'Nafas yo\'li', icon: '🫁',
    color: 'cyan',
    keys: ['shortness_of_breath','cough','wheezing','difficulty_breathing','chest_tightness',
           'congestion_in_chest','coughing_up_sputum','hemoptysis','apnea',
           'abnormal_breathing_sounds','hurts_to_breath','rib_pain','breathing_fast'],
  },
  {
    id: 'Yurak', label: 'Yurak', icon: '❤️',
    color: 'red',
    keys: ['palpitations','irregular_heartbeat','increased_heart_rate','decreased_heart_rate',
           'sharp_chest_pain','burning_chest_pain','peripheral_edema','leg_swelling',
           'ankle_swelling'],
  },
  {
    id: 'Hazm', label: 'Hazm tizimi', icon: '🤢',
    color: 'yellow',
    keys: ['nausea','vomiting','vomiting_blood','diarrhea','constipation','sharp_abdominal_pain',
           'upper_abdominal_pain','lower_abdominal_pain','burning_abdominal_pain','side_pain',
           'stomach_bloating','heartburn','regurgitation','blood_in_stool','melena',
           'rectal_bleeding','changes_in_stool_appearance','pain_of_the_anus',
           'itching_of_the_anus','mass_or_swelling_around_the_anus','groin_pain'],
  },
  {
    id: 'Muskullar', label: "Muskullar & Bo'g'im", icon: '🦴',
    color: 'amber',
    keys: ['joint_pain','back_pain','low_back_pain','neck_pain','shoulder_pain','knee_pain',
           'hip_pain','leg_pain','arm_pain','foot_or_toe_pain','ankle_pain','elbow_pain',
           'wrist_pain','hand_or_finger_pain','bones_are_painful','back_cramps_or_spasms',
           'cramps_and_spasms','shoulder_stiffness_or_tightness','knee_stiffness_or_tightness',
           'back_stiffness_or_tightness','hip_stiffness_or_tightness','arm_stiffness_or_tightness',
           'hand_or_finger_stiffness_or_tightness','lower_body_pain'],
  },
  {
    id: 'Teri', label: 'Teri', icon: '🩹',
    color: 'lime',
    keys: ['skin_rash','itching_of_skin','skin_lesion','abnormal_appearing_skin','skin_growth',
           'skin_moles','warts','acne_or_pimples','skin_swelling','skin_irritation',
           'itchy_scalp','irregular_appearing_scalp','diaper_rash','jaundice',
           'irregular_appearing_nails'],
  },
  {
    id: 'Siydik', label: 'Siydik yo\'li', icon: '🚽',
    color: 'indigo',
    keys: ['frequent_urination','painful_urination','blood_in_urine','involuntary_urination',
           'retention_of_urine','low_urine_output','excessive_urination_at_night','hesitancy',
           'unusual_color_or_odor_to_urine','symptoms_of_bladder','symptoms_of_the_kidneys',
           'kidney_mass','symptoms_of_prostate'],
  },
  {
    id: 'Ayollar', label: "Ayollar sog'lig'i", icon: '🌸',
    color: 'pink',
    keys: ['vaginal_itching','vaginal_discharge','vaginal_pain','vaginal_redness',
           'pain_during_intercourse','intermenstrual_bleeding','heavy_menstrual_flow',
           'long_menstrual_periods','painful_menstruation','unpredictable_menstruation',
           'frequent_menstruation','blood_clots_during_menstrual_periods','infertility',
           'pain_during_pregnancy','problems_during_pregnancy',
           'spotting_or_bleeding_during_pregnancy','uterine_contractions','recent_pregnancy',
           'pelvic_pain'],
  },
];

const CAT_COLORS = {
  blue:   { btn: 'bg-blue-600 text-white',    light: 'bg-blue-50 border-blue-200 text-blue-700' },
  orange: { btn: 'bg-orange-500 text-white',  light: 'bg-orange-50 border-orange-200 text-orange-700' },
  purple: { btn: 'bg-purple-600 text-white',  light: 'bg-purple-50 border-purple-200 text-purple-700' },
  violet: { btn: 'bg-violet-600 text-white',  light: 'bg-violet-50 border-violet-200 text-violet-700' },
  teal:   { btn: 'bg-teal-600 text-white',    light: 'bg-teal-50 border-teal-200 text-teal-700' },
  sky:    { btn: 'bg-sky-500 text-white',     light: 'bg-sky-50 border-sky-200 text-sky-700' },
  cyan:   { btn: 'bg-cyan-600 text-white',    light: 'bg-cyan-50 border-cyan-200 text-cyan-700' },
  red:    { btn: 'bg-red-500 text-white',     light: 'bg-red-50 border-red-200 text-red-700' },
  yellow: { btn: 'bg-yellow-500 text-white',  light: 'bg-yellow-50 border-yellow-200 text-yellow-700' },
  amber:  { btn: 'bg-amber-500 text-white',   light: 'bg-amber-50 border-amber-200 text-amber-700' },
  lime:   { btn: 'bg-lime-600 text-white',    light: 'bg-lime-50 border-lime-200 text-lime-700' },
  indigo: { btn: 'bg-indigo-600 text-white',  light: 'bg-indigo-50 border-indigo-200 text-indigo-700' },
  pink:   { btn: 'bg-pink-500 text-white',    light: 'bg-pink-50 border-pink-200 text-pink-700' },
};

const ALL_FALLBACK = [...new Set(CATEGORIES.flatMap(c => c.keys))];

export default function SymptomForm({ onSuccess }) {
  const [allSymptoms, setAllSymptoms] = useState([]);
  const [search, setSearch]           = useState('');
  const [catId, setCatId]             = useState('Barchasi');
  const [selected, setSelected]       = useState([]);
  const [form, setForm]               = useState({ duration_days: 3, past_diseases: '', chronic_diseases: '', allergies: '' });
  const [step, setStep]               = useState(1);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');

  useEffect(() => {
    api.get('/user/symptoms')
      .then(({ data }) => setAllSymptoms(Array.isArray(data) && data.length > 0 ? data : ALL_FALLBACK))
      .catch(() => setAllSymptoms(ALL_FALLBACK));
  }, []);

  const symptoms = allSymptoms.length > 0 ? allSymptoms : ALL_FALLBACK;
  const activeCat = CATEGORIES.find(c => c.id === catId) || CATEGORIES[0];

  const visible = (() => {
    let list = symptoms;
    if (catId !== 'Barchasi' && activeCat.keys.length > 0)
      list = list.filter(s => activeCat.keys.includes(s));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        uz(s).toLowerCase().includes(q) || s.toLowerCase().includes(q)
      );
    }
    return list;
  })();

  const toggle = (s) => {
    if (selected.includes(s)) setSelected(p => p.filter(x => x !== s));
    else if (selected.length < 20) setSelected(p => [...p, s]);
  };

  const handleSubmit = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/user/submit-report', {
        symptoms: selected,
        duration_days: parseInt(form.duration_days) || 3,
        past_diseases: form.past_diseases || "Ko'rsatilmagan",
        chronic_diseases: form.chronic_diseases || "Yo'q",
        allergies: form.allergies || "Yo'q",
      });
      onSuccess(data.message);
    } catch (e) {
      setError(e.response?.data?.message || "Xato yuz berdi. Qayta urinib ko'ring.");
      setLoading(false);
    }
  };

  /* ── LOADING ── */
  if (loading) return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-14 text-center">
      <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
        <svg className="w-8 h-8 text-blue-500 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </div>
      <h3 className="text-xl font-extrabold text-slate-800 mb-2">AI tahlil qilinmoqda...</h3>
      <p className="text-slate-400 text-sm leading-relaxed">
        Sun'iy intellekt simptomlaringizni ko'rib chiqmoqda.<br/>Bu 10–30 soniya olishi mumkin.
      </p>
    </div>
  );

  /* ── STEP 1 ── */
  if (step === 1) return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

      {/* ── Header ── */}
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-extrabold shadow-sm">1</div>
          <span className="font-bold text-slate-800">Simptomlarni tanlang</span>
          <div className="hidden sm:flex items-center gap-2 ml-1">
            <div className="w-6 h-0.5 bg-slate-200"/>
            <div className="w-7 h-7 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center text-xs font-bold">2</div>
            <span className="text-sm text-slate-400">Qo'shimcha</span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-1.5">
          <span className={`text-sm font-extrabold ${selected.length > 0 ? 'text-blue-600' : 'text-slate-400'}`}>{selected.length}</span>
          <span className="text-slate-300 text-sm font-medium">/20</span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row" style={{ minHeight: 560 }}>

        {/* ── Chap panel: kategoriyalar ── */}
        <div className="lg:w-56 xl:w-60 border-b lg:border-b-0 lg:border-r border-slate-100 bg-slate-50/60 flex-shrink-0 flex flex-col">

          {/* Qidiruv */}
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
              </svg>
              <input
                className="w-full border border-slate-200 rounded-xl pl-9 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
                placeholder="O'zbekcha qidiring..."
                value={search}
                onChange={e => { setSearch(e.target.value); if (e.target.value) setCatId('Barchasi'); }}
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Kategoriya ro'yxati */}
          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {CATEGORIES.map(cat => {
              const count = cat.id === 'Barchasi'
                ? symptoms.length
                : cat.keys.filter(k => symptoms.includes(k)).length;
              const isActive = catId === cat.id;
              const color = CAT_COLORS[cat.color] || CAT_COLORS.blue;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setCatId(cat.id); setSearch(''); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all active:scale-[0.97] ${
                    isActive ? color.btn : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  <span className="text-base leading-none">{cat.icon}</span>
                  <span className="flex-1 text-left truncate">{cat.label}</span>
                  <span className={`text-xs flex-shrink-0 ${isActive ? 'opacity-70' : 'text-slate-400'}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── O'ng panel: simptomlar ── */}
        <div className="flex-1 flex flex-col p-4 gap-3 min-w-0">

          {/* Tanlangan simptomlar */}
          {selected.length > 0 && (
            <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
              <p className="text-xs font-extrabold text-blue-600 uppercase tracking-wide mb-2">
                Tanlangan ({selected.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selected.map(s => (
                  <button key={s} onClick={() => toggle(s)}
                    className="group bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-red-500 transition-colors active:scale-[0.97]">
                    {uz(s)}
                    <svg className="w-3 h-3 opacity-60 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sarlavha */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {catId !== 'Barchasi' && (
                <span className={`text-sm px-2.5 py-1 rounded-lg border font-semibold ${CAT_COLORS[activeCat.color]?.light}`}>
                  {activeCat.icon} {activeCat.label}
                </span>
              )}
              <span className="text-xs text-slate-400 font-medium">
                {search
                  ? `"${search}" — ${visible.length} natija`
                  : `${visible.length} ta simptom`}
              </span>
            </div>
            {selected.length >= 20 && (
              <span className="text-xs text-amber-600 font-semibold bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                Maks 20 ta
              </span>
            )}
          </div>

          {/* Simptomlar grid */}
          <div className="flex-1 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/40 p-3" style={{ minHeight: 220 }}>
            {visible.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-slate-400">
                <svg className="w-8 h-8 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <span className="text-sm">Topilmadi</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {visible.map(s => {
                  const isSel = selected.includes(s);
                  const isDisabled = !isSel && selected.length >= 20;
                  const color = CAT_COLORS[activeCat.color] || CAT_COLORS.blue;
                  return (
                    <button
                      key={s}
                      onClick={() => toggle(s)}
                      disabled={isDisabled}
                      title={s.replace(/_/g, ' ')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all active:scale-[0.97] ${
                        isSel
                          ? color.btn + ' shadow-sm'
                          : isDisabled
                          ? 'bg-slate-100 text-slate-300 border-slate-100 cursor-not-allowed'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {uz(s)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Davomiylik + Tugma */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-3 bg-slate-100 rounded-xl px-4 py-2.5 flex-shrink-0">
              <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <span className="text-sm font-semibold text-slate-700">Davomiylik:</span>
              <input
                type="number" min={1} max={365}
                value={form.duration_days}
                onChange={e => setForm({ ...form, duration_days: e.target.value })}
                className="w-14 bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm text-center font-bold focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <span className="text-sm text-slate-500 font-medium">kun</span>
            </div>
            <button
              disabled={selected.length === 0}
              onClick={() => setStep(2)}
              className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            >
              {selected.length === 0
                ? 'Simptom tanlang'
                : `Davom etish → (${selected.length} ta tanlandi)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  /* ── STEP 2 ── */
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-slate-200 text-slate-500 rounded-full flex items-center justify-center text-xs font-bold">1</div>
          <div className="w-6 h-0.5 bg-blue-300"/>
          <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-extrabold shadow-sm">2</div>
          <span className="font-bold text-slate-800">Qo'shimcha ma'lumot</span>
        </div>
        <span className="text-xs text-slate-400 font-medium">{selected.length} ta simptom</span>
      </div>

      <div className="p-6">
        <p className="text-sm text-slate-400 mb-5 leading-relaxed">
          Bu ma'lumotlar tahlil aniqligini oshiradi.{' '}
          <span className="font-semibold text-slate-600">Ixtiyoriy</span> — to'ldirmasangiz ham bo'ladi.
        </p>

        <div className="grid sm:grid-cols-3 gap-4 mb-5">
          {[
            { label: "O'tgan kasalliklar", field: 'past_diseases',    placeholder: "pnevmoniya, appenditsit..." },
            { label: 'Surunkali kasalliklar', field: 'chronic_diseases', placeholder: "diabet, gipertoniya..." },
            { label: 'Allergiyalar',        field: 'allergies',       placeholder: "penitsillin, changpoya..." },
          ].map(({ label, field, placeholder }) => (
            <div key={field}>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
              <input
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 hover:border-slate-300 transition-shadow"
                placeholder={placeholder}
                value={form[field]}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
              />
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-5">
          <p className="text-xs font-extrabold text-blue-600 uppercase tracking-wide mb-2">Yuborilajak ma'lumotlar:</p>
          <p className="text-sm font-semibold text-slate-700 mb-2.5">
            {selected.length} ta simptom • {form.duration_days} kun davomida
          </p>
          <div className="flex flex-wrap gap-1.5">
            {selected.slice(0, 12).map(s => (
              <span key={s} className="bg-white border border-blue-200 text-blue-700 px-2.5 py-1 rounded-lg text-xs font-semibold">
                {uz(s)}
              </span>
            ))}
            {selected.length > 12 && (
              <span className="text-xs text-slate-400 font-medium self-center">+{selected.length - 12} ta</span>
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
            <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <p className="text-red-600 text-sm font-medium">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={() => setStep(1)}
            className="border border-slate-200 text-slate-600 px-6 py-3 rounded-xl font-semibold text-sm hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-[0.98]">
            ← Orqaga
          </button>
          <button onClick={handleSubmit}
            className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
            </svg>
            AI tahlilga yuborish
          </button>
        </div>
      </div>
    </div>
  );
}
