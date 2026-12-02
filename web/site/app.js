'use strict';
/* AgnyRon web app. All dynamic text goes through textContent (never innerHTML) so it cannot run as code. */
const API = '';
const LANGS = ['hinglish', 'hindi', 'english'], MODS = ['auto', 'image', 'video', 'audio', 'url'];
const $ = (s, r) => (r || document).querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/* ---------- storage ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
function loadChats() {
  const a = LS.get('agny.chats', []);
  if (!Array.isArray(a)) return [];
  return a.filter(c => c && typeof c.id === 'string' && typeof c.title === 'string' && Array.isArray(c.msgs) && MODS.includes(c.module)).slice(0, 100);
}
const S = {
  stage: 'splash', ui: LANGS.includes(LS.get('agny.ui')) ? LS.get('agny.ui') : 'hinglish', msgLang: null,
  theme: LS.get('agny.theme') === 'light' ? 'light' : 'dark', module: 'auto', side: false, chats: loadChats(), cur: null,
  busy: false, scan: null, pending: null, health: 'checking', menu: null, ov: null, toast: '', draft: '', rec: null, fresh: null, scrollBottom: false
};
function save() {
  S.chats = S.chats.slice(0, 100);
  for (let i = 0; i < 25; i++) { if (LS.set('agny.chats', S.chats)) return; S.chats.pop(); }
}

/* ---------- text ---------- */
const EN = {
  newChat: 'New chat', language: 'Language', darkMode: 'Dark Mode', clearAll: 'Clear All', history: 'History:', noHist: 'No chats yet.',
  auto: 'Auto', image: 'Image', video: 'Video', audio: 'Audio', url: 'URL', whatDetect: 'What you want to detect?', also: 'You can also:',
  install: 'Install', feedback: 'Feedback', tag: 'Detect • Verify • Stay Safe', ph: 'Detect...',
  w_image: 'Welcome, please upload the image.', w_video: 'Welcome, please upload the video.', w_audio: 'Welcome, please upload the audio.',
  w_url: 'Welcome, please upload the URL.', checking: 'Uploaded, system is checking...', uploading: 'Uploading...',
  camera: 'Camera', gallery: 'Gallery', files: 'Files', drive: 'Google Drive', finder: 'Finder', filemgr: 'File Manager', icloud: 'iCloud Drive',
  tipDrive: 'In the list that opens, choose Google Drive.', tipIcloud: 'In the list that opens, choose iCloud Drive.',
  permAsk: 'Give AgnyRon access of', permAll: 'Give AgnyRon access of Camera, Gallery, Files and Microphone?',
  always: 'Always allow while using AgnyRon', once: 'Only this time', never: 'Never allow',
  f_camera: 'Camera', f_gallery: 'Gallery', f_files: 'Files', f_mic: 'Microphone',
  verdict: 'Verdict', score: 'Score', layer: 'Layer', of: 'of', skipped: 'Skipped', summary: 'Summary',
  prelim: 'Preliminary: the fusion model is not trained yet, so this is only a hint.',
  scamT: 'Scam warning', scamA: 'Scam-related words were found. Never share OTP, PIN, CVV or bank details, and do not install apps from unknown links.',
  scansLeft: 'Scans left today', pdf: 'Download PDF for more details and to report to Cyber Crime', pdfBusy: 'Preparing PDF...',
  helpline: 'National Cyber Crime Helpline: 1930', disc: 'AgnyRon provides AI-assisted digital forensic analysis for awareness and preliminary verification. For cyber fraud reporting, contact National Cyber Crime Helpline: 1930.',
  explNA: 'Explanation is not available right now.', sample: '',
  n_trimmed: 'Only the first 30 seconds were checked.', n_downscaled: 'The image was reduced in size before checking.',
  n_compressed: 'This image looks compressed (for example from WhatsApp), so the camera-noise layer counts less.',
  n_short_pulse: 'The video is short, so the heartbeat reading is less reliable.', n_url_timeout: 'The website did not answer in time.',
  netErr: 'Cannot reach the server. It may be waking up, please try again in a minute.', other: 'Please talk in HINGLISH, HINDI, or ENGLISH.',
  mismatch: 'This looks like a {k}. Please open the {k} page.', tooBig: 'This file is too large.', badType: 'This file type is not supported.',
  daily: 'Daily limit reached: 20 scans per 24 hours.', cooldown: 'Please wait 5 seconds between scans.', busy: 'Server is busy. Please try again in a minute.',
  genericErr: 'Something went wrong. Please try again.', needUrl: 'Please paste a link that starts with http:// or https://.',
  micNo: 'Voice typing is not supported on this browser.', camDenied: 'Camera or microphone could not be opened.',
  ren: 'Rename', del: 'Delete', save: 'Save', cancel: 'Cancel', ok: 'OK', yes: 'Yes, clear', close: 'Close',
  confirmClear: 'Clear all history and the current chat?', confirmDel: 'Delete this chat?', renameT: 'Rename chat',
  installT: 'Install AgnyRon', installed: 'AgnyRon is already installed.', howIos: 'On iPhone or iPad: tap the Share button, then "Add to Home Screen".',
  howOther: 'Open your browser menu and choose "Install app" or "Add to Home screen".',
  howFrame: 'Open AgnyRon in a full browser tab first, then tap "Install app" from the menu or browser address bar.',
  openNewTab: 'Open in New Tab',
  fbT: 'Feedback', fbRate: 'How was your experience?', fbCom: 'Comment (optional)', fbSend: 'Send', fbSending: 'Sending...', fbThanks: 'Thank you for your feedback!', fbErr: 'Feedback could not be saved right now.',
  termsT: 'Terms & Conditions', agree: 'I Agree', guest: 'Continue as guest', loginSub: 'Sign in options are coming soon.',
  photo: 'Take photo', rec: 'Record video', stop: 'Stop', online: 'Server online', waking: 'Server waking up', offline: 'Server offline',
  camSwitch: 'Switch camera', camPick: 'Choose / Capture File', camFrameBlocked: 'Camera or mic is blocked inside this preview frame. Open AgnyRon in a new browser tab for live camera & mic, or choose a file below.',
  listening: 'Listening... speak now', mic: 'Record audio', recAudio: 'Record Audio', recStart: 'Start Recording', recStopScan: 'Stop & Attach', micReady: 'Tap Start Recording (at least 3s), then press Send to scan.',
  attached: 'Attached — press Send to check.',
  fine: 'Clips of 10 to 30 seconds with one clear face work best. Results are probabilities, not proof.', back: 'Close sidebar', menu: 'Open sidebar',
  newTitle: 'New chat', fileLbl: 'file', sendB: 'Send', micB: 'Voice typing / Record audio', attachB: 'Attach'
};
const HG = {
  noHist: 'Abhi koi chat nahi.',
  tipDrive: 'Jo list khulegi usme Google Drive chuniye.', tipIcloud: 'Jo list khulegi usme iCloud Drive chuniye.',
  verdict: 'Natija', score: 'Score', layer: 'Layer', of: 'ka', skipped: 'Skip hua', summary: 'Saransh',
  prelim: 'Preliminary: fusion model abhi train nahi hua, isliye ye sirf ek sanket hai.',
  scamT: 'Scam warning', scamA: 'Scam se jude shabd mile hain. OTP, PIN, CVV ya bank details kisi se share mat karo, aur anjaan link se app install mat karo.',
  scansLeft: 'Aaj ke bache scan', pdfBusy: 'PDF ban rahi hai...',
  helpline: 'National Cyber Crime Helpline: 1930', disc: 'AgnyRon awareness aur shuruaati jaanch ke liye AI-assisted digital forensic analysis deta hai. Cyber fraud report karne ke liye National Cyber Crime Helpline 1930 par sampark karein.',
  explNA: 'Explanation abhi nahi mil paayi.',
  n_trimmed: 'Sirf pehle 30 second check hue.', n_downscaled: 'Check se pehle image ka size chhota kiya gaya.',
  n_compressed: 'Ye image compress lag rahi hai (jaise WhatsApp se), isliye camera-noise layer ka asar kam hai.',
  n_short_pulse: 'Video chhota hai, isliye dhadkan ki reading kam bharose ki hai.', n_url_timeout: 'Website ne samay par jawab nahi diya.',
  netErr: 'Server tak nahi pahunch paaye. Shayad wo jaag raha hai, ek minute baad dobara try karein.', mismatch: 'Ye {k} lag raha hai. Kripya {k} page kholein.',
  tooBig: 'Ye file bahut badi hai.', badType: 'Ye file type support nahi hota.', daily: 'Roz ki limit poori: 24 ghante me 20 scan.',
  cooldown: 'Do scan ke beech 5 second ruk jaiye.', busy: 'Server busy hai. Ek minute baad try karein.', genericErr: 'Kuch gadbad ho gayi. Dobara try karein.',
  needUrl: 'Kripya http:// ya https:// se shuru hone wala link daalein.', micNo: 'Is browser me voice typing nahi chalti.', camDenied: 'Camera ya microphone nahi khul paaya.',
  ren: 'Naam badlo', del: 'Delete', save: 'Save', cancel: 'Cancel', yes: 'Haan, saaf karo', close: 'Band karo',
  confirmClear: 'Poori history aur current chat saaf kar dein?', confirmDel: 'Ye chat delete karein?', renameT: 'Chat ka naam badlein',
  installT: 'AgnyRon install karein', installed: 'AgnyRon pehle se install hai.', howIos: 'iPhone ya iPad par: Share button dabayein, phir "Add to Home Screen".',
  howOther: 'Browser menu kholein aur "Install app" ya "Add to Home screen" chuniye.',
  howFrame: 'Install karne ke liye pehle AgnyRon ko full browser tab me kholein, phir browser menu se "Install app" chuniye.',
  openNewTab: 'Naye Tab me Kholein',
  fbRate: 'Aapka experience kaisa raha?', fbCom: 'Comment (zaroori nahi)', fbSend: 'Bhejein', fbSending: 'Bhej rahe hain...', fbThanks: 'Feedback ke liye shukriya!', fbErr: 'Abhi feedback save nahi ho paaya.',
  loginSub: 'Sign in ke options jaldi aayenge.',
  photo: 'Photo kheenchein', rec: 'Video record karein', stop: 'Rokein', online: 'Server online', waking: 'Server jaag raha hai', offline: 'Server offline',
  camSwitch: 'Camera badlein', camPick: 'File / Camera chunein', camFrameBlocked: 'Is preview frame me camera ya mic block hai. Live camera/mic ke liye AgnyRon ko naye tab me kholein, ya neeche se file chunein.',
  listening: 'Sun rahe hain... boliye', mic: 'Audio record karein', recAudio: 'Audio Record Karein', recStart: 'Recording Shuru Karein', recStopScan: 'Rokein aur Jodein', micReady: 'Kam se kam 3 second record karein, phir Send dabakar check karein.',
  attached: 'File jud gayi — check karne ke liye Send dabayein.',
  fine: '10 se 30 second ki clip jisme ek saaf chehra ho, sabse achhi chalti hai. Natija sambhavna hai, saboot nahi.', back: 'Sidebar band karo', menu: 'Sidebar kholo',
  newTitle: 'Nayi chat', sendB: 'Bhejein', micB: 'Bolkar likhein / Audio record', attachB: 'Jodein'
};
const HI = {
  newChat: 'नई चैट', language: 'भाषा', darkMode: 'डार्क मोड', clearAll: 'सब साफ़ करें', history: 'हिस्ट्री:', noHist: 'अभी कोई चैट नहीं।',
  auto: 'ऑटो', image: 'इमेज', video: 'वीडियो', audio: 'ऑडियो', url: 'URL', whatDetect: 'आप क्या जाँचना चाहते हैं?', also: 'आप ये भी कर सकते हैं:',
  install: 'इंस्टॉल', feedback: 'फीडबैक',
  w_image: 'स्वागत है, कृपया इमेज अपलोड करें।', w_video: 'स्वागत है, कृपया वीडियो अपलोड करें।', w_audio: 'स्वागत है, कृपया ऑडियो अपलोड करें।',
  w_url: 'स्वागत है, कृपया URL डालें।', checking: 'अपलोड हो गया, सिस्टम जाँच रहा है...', uploading: 'अपलोड हो रहा है...',
  camera: 'कैमरा', gallery: 'गैलरी', files: 'फ़ाइलें', drive: 'गूगल ड्राइव', finder: 'फ़ाइंडर', filemgr: 'फ़ाइल मैनेजर', icloud: 'iCloud ड्राइव',
  tipDrive: 'जो सूची खुले उसमें गूगल ड्राइव चुनें।', tipIcloud: 'जो सूची खुले उसमें iCloud ड्राइव चुनें।',
  permAsk: 'AgnyRon को इसका एक्सेस दें:', permAll: 'AgnyRon को कैमरा, गैलरी, फ़ाइलें और माइक्रोफ़ोन का एक्सेस दें?',
  always: 'AgnyRon इस्तेमाल करते समय हमेशा अनुमति', once: 'सिर्फ़ इस बार', never: 'कभी अनुमति नहीं',
  f_camera: 'कैमरा', f_gallery: 'गैलरी', f_files: 'फ़ाइलें', f_mic: 'माइक्रोफ़ोन',
  verdict: 'नतीजा', score: 'स्कोर', layer: 'लेयर', of: 'में से', skipped: 'छोड़ा गया', summary: 'सारांश',
  prelim: 'प्रारंभिक: फ्यूज़न मॉडल अभी ट्रेन नहीं हुआ है, इसलिए यह केवल एक संकेत है।',
  scamT: 'स्कैम चेतावनी', scamA: 'स्कैम से जुड़े शब्द मिले हैं। OTP, PIN, CVV या बैंक की जानकारी किसी से साझा न करें और अनजान लिंक से ऐप इंस्टॉल न करें।',
  scansLeft: 'आज के बचे स्कैन', pdf: 'ज़्यादा जानकारी और साइबर क्राइम में रिपोर्ट के लिए PDF डाउनलोड करें', pdfBusy: 'PDF बन रही है...',
  helpline: 'राष्ट्रीय साइबर क्राइम हेल्पलाइन: 1930', disc: 'AgnyRon जागरूकता और प्रारंभिक जाँच के लिए AI-सहायता प्राप्त डिजिटल फॉरेंसिक विश्लेषण देता है। साइबर फ्रॉड की रिपोर्ट के लिए राष्ट्रीय साइबर क्राइम हेल्पलाइन 1930 पर संपर्क करें।',
  explNA: 'अभी व्याख्या उपलब्ध नहीं है।',
  n_trimmed: 'सिर्फ़ पहले 30 सेकंड जाँचे गए।', n_downscaled: 'जाँच से पहले इमेज का आकार घटाया गया।',
  n_compressed: 'यह इमेज कंप्रेस लग रही है (जैसे WhatsApp से), इसलिए कैमरा-नॉइज़ लेयर का असर कम है।',
  n_short_pulse: 'वीडियो छोटा है, इसलिए धड़कन की रीडिंग कम भरोसेमंद है।', n_url_timeout: 'वेबसाइट ने समय पर जवाब नहीं दिया।',
  netErr: 'सर्वर तक नहीं पहुँच पाए। शायद वह जाग रहा है, एक मिनट बाद फिर कोशिश करें।', mismatch: 'यह {k} लग रहा है। कृपया {k} पेज खोलें।',
  tooBig: 'यह फ़ाइल बहुत बड़ी है।', badType: 'यह फ़ाइल टाइप समर्थित नहीं है।', daily: 'रोज़ की सीमा पूरी: 24 घंटे में 20 स्कैन।',
  cooldown: 'दो स्कैन के बीच 5 सेकंड रुकें।', busy: 'सर्वर व्यस्त है। एक मिनट बाद कोशिश करें।', genericErr: 'कुछ गड़बड़ हो गई। फिर कोशिश करें।',
  needUrl: 'कृपया http:// या https:// से शुरू होने वाला लिंक डालें।', micNo: 'इस ब्राउज़र में बोलकर लिखना उपलब्ध नहीं है।', camDenied: 'कैमरा या माइक्रोफ़ोन नहीं खुल पाया।',
  ren: 'नाम बदलें', del: 'हटाएँ', save: 'सहेजें', cancel: 'रद्द करें', ok: 'ठीक है', yes: 'हाँ, साफ़ करें', close: 'बंद करें',
  confirmClear: 'पूरी हिस्ट्री और मौजूदा चैट साफ़ करें?', confirmDel: 'यह चैट हटाएँ?', renameT: 'चैट का नाम बदलें',
  installT: 'AgnyRon इंस्टॉल करें', installed: 'AgnyRon पहले से इंस्टॉल है।', howIos: 'iPhone या iPad पर: Share बटन दबाएँ, फिर "Add to Home Screen"।',
  howOther: 'ब्राउज़र मेन्यू खोलें और "Install app" या "Add to Home screen" चुनें।',
  howFrame: 'इंस्टॉल करने के लिए पहले AgnyRon को पूरे ब्राउज़र टैब में खोलें, फिर ब्राउज़र मेन्यू से "Install app" चुनें।',
  openNewTab: 'नए टैब में खोलें',
  fbT: 'फीडबैक', fbRate: 'आपका अनुभव कैसा रहा?', fbCom: 'टिप्पणी (वैकल्पिक)', fbSend: 'भेजें', fbSending: 'भेजा जा रहा है...', fbThanks: 'फीडबैक के लिए धन्यवाद!', fbErr: 'अभी फीडबैक सहेजा नहीं जा सका।',
  termsT: 'Terms & Conditions', agree: 'I Agree', guest: 'गेस्ट के रूप में आगे बढ़ें', loginSub: 'साइन-इन के विकल्प जल्द आएँगे।',
  photo: 'फ़ोटो लें', rec: 'वीडियो रिकॉर्ड करें', stop: 'रोकें', online: 'सर्वर ऑनलाइन', waking: 'सर्वर जाग रहा है', offline: 'सर्वर ऑफ़लाइन',
  camSwitch: 'कैमरा बदलें', camPick: 'फ़ाइल / कैमरा चुनें', camFrameBlocked: 'इस प्रीव्यू फ़्रेम में कैमरा या माइक ब्लॉक है। लाइव कैमरा/माइक के लिए AgnyRon को नए टैब में खोलें, या नीचे से फ़ाइल चुनें।',
  listening: 'सुन रहे हैं... बोलिए', mic: 'ऑडियो रिकॉर्ड करें', recAudio: 'ऑडियो रिकॉर्ड करें', recStart: 'रिकॉर्डिंग शुरू करें', recStopScan: 'रोकें और जोड़ें', micReady: 'कम से कम 3 सेकंड रिकॉर्ड करें, फिर जाँच के लिए भेजें दबाएँ।',
  attached: 'फ़ाइल जुड़ गई — जाँच शुरू करने के लिए भेजें दबाएँ।',
  fine: '10 से 30 सेकंड की क्लिप जिसमें एक साफ़ चेहरा हो, सबसे अच्छी चलती है। नतीजा संभावना है, सबूत नहीं।', back: 'साइडबार बंद करें', menu: 'साइडबार खोलें',
  newTitle: 'नई चैट', sendB: 'भेजें', micB: 'बोलकर लिखें / ऑडियो रिकॉर्ड', attachB: 'जोड़ें'
};
const DICT = { english: EN, hinglish: Object.assign({}, EN, HG), hindi: Object.assign({}, EN, HG, HI) };
const t = (k, v) => { let s = (DICT[S.ui] || EN)[k]; if (s == null) s = EN[k] || k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const VERD = {
  english: {}, hinglish: { 'LIKELY REAL': 'SHAYAD ASLI', 'LIKELY FAKE': 'SHAYAD NAKLI', 'UNCERTAIN': 'PAKKA NAHI', 'SAFE': 'SAFE', 'UNSAFE': 'UNSAFE', 'SAFE, BUT BE CAREFUL': 'SAFE, PAR SAVDHAN' },
  hindi: { 'LIKELY REAL': 'शायद असली', 'LIKELY FAKE': 'शायद नकली', 'UNCERTAIN': 'पक्का नहीं', 'SAFE': 'सुरक्षित', 'UNSAFE': 'असुरक्षित', 'SAFE, BUT BE CAREFUL': 'सुरक्षित, पर सावधान रहें' }
};
const GATE = {
  'NOT CHECKABLE: Image must be at least 45 KB and 224x224 pixels.': { hinglish: 'CHECK NAHI HO SAKTA: Image kam se kam 45 KB aur 224x224 pixels ki honi chahiye.', hindi: 'जाँच नहीं हो सकती: इमेज कम से कम 45 KB और 224x224 पिक्सल की होनी चाहिए।' },
  'NOT CHECKABLE: Video must be at least 3 seconds long and 150 KB in size.': { hinglish: 'CHECK NAHI HO SAKTA: Video kam se kam 3 second lamba aur 150 KB ka hona chahiye.', hindi: 'जाँच नहीं हो सकती: वीडियो कम से कम 3 सेकंड लंबा और 150 KB का होना चाहिए।' },
  'CANNOT DETECT: Face is not clearly visible in the video.': { hinglish: 'DETECT NAHI HO PAAYA: Video me chehra saaf nahi dikh raha.', hindi: 'पहचान नहीं हो पाई: वीडियो में चेहरा साफ़ नहीं दिख रहा।' },
  'NOT CHECKABLE: Audio must be at least 3 seconds long, 30 KB, and contain clear voice.': { hinglish: 'CHECK NAHI HO SAKTA: Audio kam se kam 3 second, 30 KB aur saaf awaaz wala hona chahiye.', hindi: 'जाँच नहीं हो सकती: ऑडियो कम से कम 3 सेकंड, 30 KB और साफ़ आवाज़ वाला होना चाहिए।' },
  'NOT CHECKABLE: Please enter a valid website URL.': { hinglish: 'CHECK NAHI HO SAKTA: Kripya sahi website URL daalein.', hindi: 'जाँच नहीं हो सकती: कृपया सही वेबसाइट URL डालें।' },
  'NOT CHECKABLE: This file type is not supported.': { hinglish: 'CHECK NAHI HO SAKTA: Ye file type support nahi hota.', hindi: 'जाँच नहीं हो सकती: यह फ़ाइल टाइप समर्थित नहीं है।' }
};

/* ---------- language detection (only Hinglish, Hindi, English are allowed) ---------- */
const HG_WORDS = new Set('hai hain nahi nahin kya kaise kaun kyun kyu kab kahan mera meri mere mujhe mujhko aap aapka aapki tum tumhara hum humara ko ka ki ke se par pe mein me karo kar karna karni kijiye kijiye batao bata batayein chahiye chahta chahti hoga hogi hota raha rahi rahe tha thi bhai yeh ye woh wo aur ya toh isko usko yahan wahan abhi bahut thoda zyada kitna kitni sab kuch koi dikhao dekho dekh samjhao samjha jaanch'.split(' '));
const EN_WORDS = new Set('the is are was were what how why can could you your i my me this that these those please with for and of in on it do does did not have has had will would should from to a an be been or but if so as at by about check tell explain help scan real fake'.split(' '));
const OT_WORDS = new Set('el la los las de que es en un una por con para como hola gracias le les des est une pour avec bonjour merci je vous nous der die das und ist nicht ich ein eine não uma você obrigado yang dan tidak saya apa selamat merhaba nasıl evet hayır ciao grazie sono perché'.split(' '));
function detectLang(text) {
  const s = String(text || '');
  const letters = s.match(/\p{L}/gu) || [];
  if (!letters.length) return null;
  let dev = 0, lat = 0, oth = 0;
  for (const ch of letters) { const c = ch.codePointAt(0); if (c >= 0x900 && c <= 0x97F) dev++; else if (c < 0x250) lat++; else oth++; }
  if (oth / letters.length >= 0.2) return 'other';
  if (dev / letters.length >= 0.3) return 'hindi';
  const w = (s.toLowerCase().match(/[a-z']+/g) || []);
  let h = 0, e = 0, o = 0;
  for (const x of w) { if (HG_WORDS.has(x)) h++; if (EN_WORDS.has(x)) e++; if (OT_WORDS.has(x)) o++; }
  if (o >= 2 || (o >= 1 && !h && !e && w.length <= 3)) return 'other';
  if (h && h >= e) return 'hinglish';
  if (e) return 'english';
  return null;
}

/* ---------- helpers ---------- */
function h(tag, a) {
  const e = document.createElement(tag);
  if (a) for (const k in a) {
    const v = a[k]; if (v == null || v === false || k === 'style') continue;
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  for (let i = 2; i < arguments.length; i++) for (const c of [].concat(arguments[i])) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
const P = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const ICONS = {
  chat: P('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>'),
  globe: P('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>'),
  moon: P('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  trash: P('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'),
  clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  left: P('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  image: P('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>'),
  play: P('<path d="M8 5l11 7-11 7z"/>'),
  music: P('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  mic: P('<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  send: P('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  dots: P('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.4"/>'),
  camera: P('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  folder: P('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  cloud: P('<path d="M7 18a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.7 1.3A3.4 3.4 0 0 1 17 18z"/>'),
  drive: P('<path d="M8 4h8l5 9-4 7H7l-4-7zM8 4l5 9M16 4l-5 9M3 13h18"/>'),
  down: P('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
  shield: P('<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/>'),
  more: P('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>'),
  panel: P('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>')
};
const icon = n => { const s = h('span', { class: 'ic' }); s.innerHTML = ICONS[n] || ''; return s; };
function toast(m) { S.toast = m; render(); clearTimeout(toast.t); toast.t = setTimeout(() => { S.toast = ''; render(); }, 3600); }
function device() {
  const ua = navigator.userAgent || '', touch = (navigator.maxTouchPoints || 0) > 1;
  if (/android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch)) return 'ios';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'mac';
  if (/Windows/i.test(ua)) return 'windows';
  return 'other';
}
const DEV = device();
const kindOf = f => {
  const m = (f.type || '').toLowerCase(), n = (f.name || '').toLowerCase();
  if (m.startsWith('image/') || /\.(jpe?g|png|webp)$/.test(n)) return 'image';
  if (m.startsWith('video/') || /\.(mp4|mov|webm)$/.test(n)) return 'video';
  if (m.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac|aac|opus)$/.test(n)) return 'audio';
  return null;
};
const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const curChat = () => S.chats.find(c => c.id === S.cur) || null;
function ensureChat(mod, title) {
  let c = curChat();
  if (!c) { c = { id: uid(), title: title || t('newTitle'), module: mod, t: Date.now(), msgs: [] }; S.chats.unshift(c); S.cur = c.id; }
  return c;
}
function addMsg(m) { const c = ensureChat(S.module); m.id = uid(); c.msgs.push(m); save(); S.scrollBottom = true; render(); return m; }

/* ---------- permissions ---------- */
const FEATS = ['camera', 'gallery', 'files', 'mic'];
function granted(f) {
  if (LS.get('agny.perm', {})[f] === 'always') return true;
  try { return !!JSON.parse(sessionStorage.getItem('agny.once') || '{}')[f]; } catch (e) { return false; }
}
function grant(f, how) {
  if (how === 'always') { const a = LS.get('agny.perm', {}); a[f] = 'always'; LS.set('agny.perm', a); }
  else if (how === 'once') { try { const o = JSON.parse(sessionStorage.getItem('agny.once') || '{}'); o[f] = 1; sessionStorage.setItem('agny.once', JSON.stringify(o)); } catch (e) { /* ignore */ } }
}
function need(f) { return granted(f) ? Promise.resolve(true) : new Promise(res => { S.ov = { type: 'perm', feat: f, res }; render(); }); }

/* ---------- backend ---------- */
function xhrPost(path, fd, onp) {
  return new Promise(res => {
    const x = new XMLHttpRequest(); x.open('POST', API + path); x.timeout = 300000; x.responseType = 'json';
    x.upload.onprogress = e => { if (e.lengthComputable && onp) onp(Math.round(100 * e.loaded / e.total)); };
    x.onload = () => res({ status: x.status, json: x.response }); x.onerror = () => res({ status: 0 }); x.ontimeout = () => res({ status: 0 }); x.send(fd);
  });
}
async function jpost(path, body) {
  try {
    const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let j = null; try { j = await r.json(); } catch (e) { /* ignore */ }
    return { status: r.status, json: j, res: r };
  } catch (e) { return { status: 0 }; }
}
async function ping() {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(API + '/api/health', { signal: ctl.signal }); S.health = r.ok ? 'online' : 'offline'; }
  catch (e) { S.health = ctl.signal.aborted ? 'waking' : 'offline'; }
  clearTimeout(to); if (S.stage === 'app' && !S.ov) render();
}
function errText(r) {
  const j = r.json || {}, m = j.message || '', L = S.msgLang || S.ui;
  if (r.status === 0) return t('netErr');
  if (GATE[m]) return GATE[m][L] || m;
  const map = { DAILY_LIMIT: 'daily', COOLDOWN: 'cooldown', BUSY: 'busy', TOO_LARGE: 'tooBig' };
  return map[j.code] ? t(map[j.code]) : (m || t('genericErr'));
}
const replyLang = () => S.msgLang || S.ui;

function stageFile(file) {
  if (S.busy || !file) return;
  const k = kindOf(file);
  if (!k) return toast(t('badType'));
  if (S.module === 'url') return toast(t('needUrl'));
  if (S.module !== 'auto' && S.module !== k) return toast(t('mismatch', { k: t(k) }));
  if (file.size > { image: 15, video: 50, audio: 20 }[k] * 1048576) return toast(t('tooBig'));
  S.pending = { file, kind: k };
  toast(t('attached'));
  render();
}
async function sendFile(file) {
  if (S.busy || !file) return;
  const k = kindOf(file);
  if (!k) return toast(t('badType'));
  if (S.module === 'url') return toast(t('needUrl'));
  if (S.module !== 'auto' && S.module !== k) return toast(t('mismatch', { k: t(k) }));
  if (file.size > { image: 15, video: 50, audio: 20 }[k] * 1048576) return toast(t('tooBig'));
  let c = curChat();
  if (c && c.module === 'auto') c.module = k;
  S.module = k;
  c = ensureChat(k, t(k) + ': ' + (file.name || '').slice(0, 36));
  if (!c.msgs.length) c.title = t(k) + ': ' + (file.name || '').slice(0, 36);
  c.module = k;
  addMsg({ role: 'user', type: 'file', name: String(file.name || 'upload').slice(0, 80), size: file.size, kind: k });
  S.busy = true; S.scan = { pct: 0, stage: 'upload' }; render();
  const fd = new FormData(); fd.append('file', file, file.name || 'upload'); fd.append('lang', replyLang());
  const r = await xhrPost('/api/scan/' + k, fd, p => { if (S.scan) { S.scan.pct = p; if (p >= 100) S.scan.stage = 'check'; scanText(); } });
  S.busy = false; S.scan = null;
  finishScan(r);
}
async function scanUrl(u) {
  if (S.busy) return;
  S.module = 'url';
  const c = ensureChat('url', t('url') + ': ' + u.replace(/^https?:\/\//, '').slice(0, 36)); c.module = 'url';
  if (!c.msgs.length) c.title = t('url') + ': ' + u.replace(/^https?:\/\//, '').slice(0, 36);
  addMsg({ role: 'user', type: 'text', text: u.slice(0, 300) });
  S.busy = true; S.scan = { pct: 100, stage: 'check' }; render();
  const fd = new FormData(); fd.append('url', u); fd.append('lang', replyLang());
  const r = await xhrPost('/api/scan/url', fd);
  S.busy = false; S.scan = null; finishScan(r);
}
function finishScan(r) {
  if (r.status === 200 && r.json && r.json.ok) { const m = addMsg({ role: 'bot', type: 'result', data: r.json }); S.fresh = m.id; setTimeout(() => { S.fresh = null; }, 6000); }
  else { addMsg({ role: 'bot', type: 'text', text: errText(r) }); if (r.status === 0) ping(); }
}
function scanText() { const el = $('#scantxt'); if (!el || !S.scan) return; el.textContent = S.scan.stage === 'upload' ? t('uploading') + ' ' + S.scan.pct + '%' : t('checking'); }

function sendText() {
  if (S.busy) return;
  if (S.pending) {
    const f = S.pending.file;
    S.pending = null;
    sendFile(f);
    return;
  }
  const inp = $('.txt'), text = ((inp && inp.value) || '').trim();
  if (!text) return;
  const isUrl = /^https?:\/\/\S+$/i.test(text) || (/^[\w-]+(\.[\w-]+)+\.[a-z]{2,}(\/\S*)?$/i.test(text));
  S.draft = ''; if (inp) inp.value = '';
  if (isUrl && (S.module === 'auto' || S.module === 'url')) return scanUrl(/^https?:\/\//i.test(text) ? text : 'https://' + text);
  const L = detectLang(text);
  if (L === 'other') { ensureChat(S.module); addMsg({ role: 'user', type: 'text', text: text.slice(0, 300) }); return addMsg({ role: 'bot', type: 'text', text: EN.other }); }
  if (L) S.msgLang = L;
  const c = ensureChat(S.module, text.slice(0, 36)); if (!c.msgs.length) c.title = text.slice(0, 36);
  addMsg({ role: 'user', type: 'text', text: text.slice(0, 300) });
  if (S.module === 'url') return addMsg({ role: 'bot', type: 'text', text: t('needUrl') });
  S.busy = true; S.scan = { pct: 100, stage: 'think' }; render();
  jpost('/api/chat', { message: text, lang: replyLang() }).then(r => {
    S.busy = false; S.scan = null;
    addMsg({ role: 'bot', type: 'text', text: (r.json && r.json.ok) ? String(r.json.reply).slice(0, 1500) : errText(r) });
  });
}

async function downloadPdf(data, btn) {
  if (btn) { btn.disabled = true; btn.textContent = t('pdfBusy'); }
  try {
    const r = await fetch(API + '/api/pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error('pdf');
    const url = URL.createObjectURL(await r.blob()), a = h('a', { href: url, download: 'AgnyRon_report_' + String(data.scan_id || 'scan') + '.pdf' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch (e) { toast(t('genericErr')); }
  if (btn) { btn.disabled = false; btn.textContent = t('pdf'); }
}

/* ---------- actions ---------- */
function newChat() { S.cur = null; S.module = 'auto'; S.side = false; S.menu = null; S.pending = null; render(); }
function go(m) { S.module = m; S.cur = null; S.side = false; S.menu = null; S.pending = null; render(); }
function openChat(id) { const c = S.chats.find(x => x.id === id); if (!c) return; S.cur = id; S.module = c.module; S.side = false; S.menu = null; S.pending = null; S.scrollBottom = true; render(); }
function setTheme() { S.theme = S.theme === 'dark' ? 'light' : 'dark'; LS.set('agny.theme', S.theme); render(); }
function setLang(l) { S.ui = l; S.msgLang = l; LS.set('agny.ui', l); S.menu = null; render(); }
function pick(accept, tip) {
  const f = h('input', { type: 'file', accept, class: 'hidden' });
  f.addEventListener('change', () => { if (f.files && f.files[0]) stageFile(f.files[0]); f.remove(); });
  f.hidden = true; document.body.append(f); if (tip) toast(tip); f.click();
}
const accepts = () => ({ image: 'image/*', video: 'video/*', audio: 'audio/*', auto: 'image/*,video/*,audio/*', url: '' }[S.module]);
function plusChoice(c) {
  S.menu = null;
  if (c === 'camera') { S.ov = { type: 'camera' }; render(); return; }
  if (c === 'mic') { S.ov = { type: 'mic' }; render(); return; }
  if (c === 'gallery') { render(); pick(S.module === 'auto' ? 'image/*,video/*' : accepts()); return; }
  render();
  pick(accepts(), c === 'drive' ? t('tipDrive') : c === 'icloud' ? t('tipIcloud') : '');
}
function plusItems() {
  const base = { android: ['camera', 'gallery', 'files', 'drive'], ios: ['camera', 'gallery', 'files', 'icloud'], mac: ['camera', 'gallery', 'finder', 'icloud'], windows: ['camera', 'gallery', 'filemgr'], other: ['camera', 'gallery', 'files'] }[DEV];
  if (S.module === 'audio') return ['mic', ...base.filter(x => x !== 'camera' && x !== 'gallery')];
  if (S.module === 'auto') return ['camera', 'mic', ...base.filter(x => x !== 'camera')];
  return base;
}
const ICON_OF = { camera: 'camera', mic: 'mic', gallery: 'image', files: 'folder', finder: 'folder', filemgr: 'folder', drive: 'drive', icloud: 'cloud' };
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
window.addEventListener('appinstalled', () => { deferredInstall = null; });
async function doInstall() {
  S.menu = null;
  if ((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone) return toast(t('installed'));
  if (deferredInstall) { const d = deferredInstall; deferredInstall = null; d.prompt(); try { await d.userChoice; } catch (e) { /* ignore */ } return; }
  S.ov = { type: 'install' }; render();
}
function openAudioRec() {
  S.ov = { type: 'mic' };
  render();
}
function toggleMic() {
  if (S.rec) { try { S.rec.stop(); } catch (e) { /* ignore */ } return; }
  if (S.module === 'audio') return openAudioRec();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return openAudioRec();
  const r = new SR(); r.lang = S.ui === 'hindi' ? 'hi-IN' : 'en-IN'; r.interimResults = true; r.continuous = false; S.rec = r;
  r.onstart = () => { toast(t('listening')); };
  r.onresult = e => { let s = ''; for (const x of e.results) s += x[0].transcript; const i = $('.txt'); if (i) { i.value = s; S.draft = s; } };
  r.onend = () => { S.rec = null; render(); };
  r.onerror = ev => {
    S.rec = null;
    const err = ev && ev.error;
    if (err === 'no-speech') { render(); return; }
    openAudioRec();
  };
  try { r.start(); } catch (e) { S.rec = null; openAudioRec(); return; }
  render();
}

/* ---------- views ---------- */
function splashView() { return h('div', { class: 'splash' }, h('img', { src: '/assets/aistudio/file_00000000c3808211a1bb1123510e704a_aa039c52.png', alt: 'AgnyRon' })); }
const TERMS = [
  ['Device & Media Access Permissions (Camera, Gallery, Files & Mic)', 'AgnyRon will have access to your Camera, Gallery, Files, and Microphone when you capture or upload content for scanning.'],
  ['Third-Party Data Processing', 'Your uploaded media, extracted technical metrics, or URLs are sent to trusted third-party AI and cloud services (Hugging Face Spaces and Groq Cloud API) to analyze and generate results.'],
  ['Code & Intellectual Property Protection', '© 2026 AgnyRon. All Rights Reserved. All source code, forensic algorithms, models, design, branding, and future updates of AgnyRon are exclusive to the Founder. Anyone can view the code, but no one can do anything with the code or cannot copy it without permission from the Founder.']
];
function termsView() {
  return h('div', { class: 'gate' }, h('div', { class: 'card', role: 'dialog', 'aria-modal': 'true' },
    h('img', { class: 'logo-lg', src: '/img/i192.png', alt: '' }), h('h1', { text: 'Terms & Conditions' }),
    TERMS.map((c, i) => h('div', { class: 'clause' }, h('b', { text: (i + 1) + '. ' + c[0] }), h('span', { text: c[1] }))),
    h('button', { class: 'btn pri block', text: 'I Agree', onclick: () => { S.stage = 'login'; render(); } })));
}
function loginView() {
  return h('div', { class: 'gate' }, h('div', { class: 'card' },
    h('img', { class: 'logo-lg', src: '/img/i192.png', alt: '' }), h('h1', { text: 'AgnyRon' }), h('p', { class: 'sub', text: t('tag') }),
    h('button', { class: 'btn pri block', text: t('guest'), onclick: enterApp }), h('p', { class: 'sub', text: t('loginSub') })));
}
function enterApp() {
  S.stage = 'app'; S.module = 'auto'; S.cur = null; S.side = false; ping();
  render();
}
function sidebar() {
  const items = [];
  S.chats.forEach((c, i) => {
    items.push(h('div', { class: 'hrow' + (c.id === S.cur ? ' act' : ''), oncontextmenu: e => { e.preventDefault(); S.menu = 'h:' + c.id; render(); } },
      h('button', { class: 'open', onclick: () => openChat(c.id) }, h('b', { text: (i + 1) + '.' }), h('span', { class: 't', text: c.title })),
      h('button', { class: 'more', 'data-menu': '1', 'aria-label': 'More', onclick: e => { e.stopPropagation(); S.menu = S.menu === 'h:' + c.id ? null : 'h:' + c.id; render(); } }, icon('more')),
      S.menu === 'h:' + c.id ? h('div', { class: 'pop-menu' },
        h('button', { text: t('ren'), onclick: () => { S.menu = null; S.ov = { type: 'rename', id: c.id }; render(); } }),
        h('button', { text: t('del'), onclick: () => { S.menu = null; S.ov = { type: 'del', id: c.id }; render(); } })) : null));
  });
  return h('aside', { class: 'side' },
    h('div', { class: 'head' }, h('div', { class: 'who' }, h('img', { class: 'logo-sm', src: '/img/i192.png', alt: '' }), 'AgnyRon')),
    h('button', { class: 'row', onclick: newChat }, icon('chat'), t('newChat')),
    h('div', { class: 'relw' }, h('button', { class: 'row', 'data-menu': '1', onclick: () => { S.menu = S.menu === 'lang' ? null : 'lang'; render(); } }, icon('globe'), t('language')),
      S.menu === 'lang' ? h('div', { class: 'pop-menu' }, LANGS.map(l => h('button', { text: { hinglish: 'Hinglish', hindi: 'हिन्दी (Hindi)', english: 'English' }[l] + (S.ui === l ? '  ✓' : ''), onclick: () => setLang(l) }))) : null),
    h('button', { class: 'row moon' + (S.theme === 'dark' ? ' on' : ''), onclick: setTheme, 'aria-pressed': String(S.theme === 'dark') }, icon('moon'), t('darkMode')),
    h('button', { class: 'row', onclick: () => { S.ov = { type: 'clear' }; render(); } }, icon('trash'), t('clearAll')),
    h('div', { class: 'lbl' }, icon('clock'), t('history')),
    h('div', { class: 'hist' }, items.length ? items : h('div', { class: 'empty', text: t('noHist') })),
    h('button', { class: 'btn back', 'aria-label': t('back'), onclick: () => { S.side = false; render(); } }, icon('left')));
}
function header() {
  return h('header', { class: 'top' },
    h('button', { class: 'tog', 'aria-label': t('menu'), onclick: () => { S.side = true; render(); } }, icon('panel')),
    h('div', { class: 'brand' }, h('img', { src: '/img/i192.png', alt: '' }), 'AgnyRon', h('span', { class: 'dot ' + S.health, title: t(S.health === 'checking' ? 'waking' : S.health) })),
    h('div', { class: 'relw' }, h('button', { class: 'icbtn', 'data-menu': '1', 'aria-label': 'Menu', onclick: () => { S.menu = S.menu === 'dots' ? null : 'dots'; render(); } }, icon('dots')),
      S.menu === 'dots' ? h('div', { class: 'pop-menu menu-r' },
        h('button', { text: t('install'), onclick: doInstall }), h('button', { text: t('feedback'), onclick: () => { S.menu = null; S.ov = { type: 'fb', rating: 0 }; render(); } })) : null));
}
function tabs() { return h('nav', { class: 'tabs' }, MODS.map(m => h('button', { class: 'tab' + (S.module === m ? ' active' : ''), 'aria-current': S.module === m ? 'page' : null, text: t(m), onclick: () => go(m) }))); }
function homeView() {
  return h('div', { class: 'wrap home' }, h('h2', { text: t('whatDetect') }),
    h('div', { class: 'kinds' }, ['image', 'video', 'audio', 'url'].map(k => h('button', { class: 'kind', onclick: () => go(k) }, icon({ image: 'image', video: 'play', audio: 'music', url: 'link' }[k]), t(k)))),
    h('div', { class: 'also' }, h('div', { class: 'also-t', text: t('also') }),
      h('div', { class: 'opts' },
        h('button', { class: 'opt-link', onclick: doInstall }, h('span', { class: 'bdot', 'aria-hidden': 'true' }), t('install')),
        h('button', { class: 'opt-link', onclick: () => { S.ov = { type: 'fb', rating: 0 }; render(); } }, h('span', { class: 'bdot', 'aria-hidden': 'true' }), t('feedback')))),
    h('button', { class: 'pill', text: t('tag'), onclick: () => { S.ov = { type: 'fire' }; render(); setTimeout(() => { if (S.ov && S.ov.type === 'fire') { S.ov = null; render(); } }, 3000); } }));
}
function dropBox(children) {
  const d = h('div', { class: 'drop' }, children);
  d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('over'); });
  d.addEventListener('dragleave', () => d.classList.remove('over'));
  d.addEventListener('drop', e => { e.preventDefault(); d.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files[0]) stageFile(e.dataTransfer.files[0]); });
  return d;
}
function resultView(m) {
  const d = m.data || {}, v = d.verdict || {}, L = (d.layers || []).filter(x => x && typeof x === 'object'), ex = d.explanations || {};
  const good = ['LIKELY REAL', 'SAFE'].includes(v.label), bad = ['LIKELY FAKE', 'UNSAFE'].includes(v.label);
  const lab = (VERD[S.ui] || {})[v.label] || v.label;
  const scam = (d.scam && d.scam.found) || [];
  return h('div', { class: 'res' + (S.fresh === m.id ? ' fresh' : '') },
    h('div', { class: 'vbadge ' + (good ? 'v-good' : bad ? 'v-bad' : 'v-mid'), text: String(lab || '') }),
    v.score != null ? h('p', { text: t('score') + ': ' + Math.round(v.score * 100) + '%' }) : null,
    v.reason ? h('p', { text: String(v.reason) }) : null,
    v.preliminary ? h('div', { class: 'note', text: t('prelim') }) : null,
    (d.notes || []).map(n => DICT.english['n_' + n] ? h('div', { class: 'note', text: t('n_' + n) }) : null),
    scam.length ? h('div', { class: 'scam' }, h('b', { text: '⚠ ' + t('scamT') }), h('div', { text: ex._scam || t('scamA') }),
      h('ul', null, scam.slice(0, 12).map(s => h('li', { text: s.category + ': ' + s.term + (s.count > 1 ? ' ×' + s.count : '') })))) : null,
    L.map((l, i) => { const row = h('div', { class: 'layer' },
        h('div', { class: 'nm', text: t('layer') + ' ' + (i + 1) + '/' + L.length + ': ' + l.name }),
        l.status !== 'ok' ? h('div', { class: 'st', text: t('skipped') + (l.note ? ' - ' + l.note : '') }) : null,
        l.status === 'ok' ? h('dl', null, Object.keys(l.values || {}).map(k => [h('dt', { text: k.replace(/_/g, ' ') }), h('dd', { text: Array.isArray(l.values[k]) ? l.values[k].join(', ') : String(l.values[k]) })])) : null,
        h('p', { text: ex[l.id] || t('explNA') }),
        l.status === 'ok' && l.note ? h('div', { class: 'st', text: l.note }) : null);
      if (S.fresh === m.id) row.style.animationDelay = (i * 0.45) + 's'; return row; }),
    ex._summary ? h('p', null, h('b', { text: t('summary') + ': ' }), ex._summary) : null,
    h('div', { class: 'row-btns' }, (() => { const b = h('button', { class: 'btn pri', text: t('pdf') }); b.addEventListener('click', () => downloadPdf(d, b)); return b; })()),
    h('div', { class: 'foot' }, t('scansLeft') + ': ' + (d.scans_left_today != null ? d.scans_left_today : '-') + ' · ' + t('helpline')),
    h('div', { class: 'foot', text: t('disc') }));
}
function msgView(m) {
  if (!m || typeof m !== 'object') return null;
  if (m.role === 'user') return h('div', { class: 'u' }, m.type === 'file' ? [icon({ image: 'image', video: 'play', audio: 'music' }[m.kind] || 'folder'), h('span', null, h('b', { text: String(m.name || '') }), h('br'), h('small', { text: fmtSize(Number(m.size) || 0) }))] : h('span', { text: String(m.text || '') }));
  return h('div', { class: 'b' }, h('img', { class: 'av', src: '/img/i192.png', alt: '' }),
    h('div', { class: 'body' }, m.type === 'result' ? resultView(m) : h('div', { class: 'txt-b', text: String(m.text || '') })));
}
function content() {
  const c = curChat();
  if (S.module === 'auto' && !c) return h('div', { class: 'content' }, homeView());
  if (!c || !c.msgs.length) return h('div', { class: 'content' }, h('div', { class: 'wrap' }, dropBox([h('div', { class: 'big', text: t('w_' + S.module) })])));
  const spokes = Array.from({ length: 12 }, () => h('i'));
  return h('div', { class: 'content' }, h('div', { class: 'wrap msgs' }, c.msgs.map(msgView),
    S.scan ? dropBox([h('div', { class: 'spin', role: 'status' }, spokes), h('div', { class: 'big', id: 'scantxt', text: S.scan.stage === 'upload' ? t('uploading') + ' ' + S.scan.pct + '%' : t('checking') })]) : null));
}
function bar() {
  const inp = h('input', { class: 'txt', type: 'text', placeholder: t('ph'), 'aria-label': 'Message', enterkeyhint: 'send', autocomplete: 'off', maxlength: '2048',
    oninput: e => { S.draft = e.target.value; }, onkeydown: e => { if (e.key === 'Enter') sendText(); } });
  const staged = S.pending ? h('div', { class: 'staged' },
    icon({ image: 'image', video: 'play', audio: 'music' }[S.pending.kind] || 'folder'),
    h('span', { class: 'sn', text: String(S.pending.file.name || 'file') }),
    h('span', { class: 'ss', text: fmtSize(Number(S.pending.file.size) || 0) }),
    h('button', { class: 'sx', 'aria-label': t('cancel'), text: '×', onclick: () => { S.pending = null; render(); } })) : null;
  return h('div', { class: 'bar' }, staged, h('div', { class: 'in' },
    S.module !== 'url' ? [h('button', { class: 'ib', 'data-menu': '1', 'aria-label': t('attachB'), onclick: () => { S.menu = S.menu === 'plus' ? null : 'plus'; render(); } }, icon('plus')), h('span', { class: 'sep' })] : null,
    inp,
    h('button', { class: 'ib' + (S.rec ? ' rec' : ''), 'aria-label': t('micB'), onclick: toggleMic }, icon('mic')),
    h('button', { class: 'ib send', 'aria-label': t('sendB'), onclick: sendText, disabled: S.busy }, icon('send')),
    S.menu === 'plus' ? h('div', { class: 'pop-menu' }, plusItems().map(c => h('button', { onclick: () => plusChoice(c) }, icon(ICON_OF[c]), t(c))), h('div', { class: 'tip', text: t('fine') })) : null),
    S.module === 'auto' && !curChat() ? null : h('div', { class: 'fine', text: t('fine') }));
}
function appView() {
  return h('div', { class: 'shell' + (S.side ? ' sideopen' : '') }, S.side ? sidebar() : null, S.side ? h('div', { class: 'backdrop', onclick: () => { S.side = false; render(); } }) : null,
    h('main', { class: 'main' }, header(), tabs(), content(), bar()));
}
function overlay() {
  const o = S.ov; if (!o) return null;
  const close = () => { S.ov = null; render(); };
  const wrap = (...k) => h('div', { class: 'ov', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'card' }, ...k));
  if (o.type === 'fire') return h('div', { class: 'fire', 'aria-hidden': 'true' }, h('span', { text: 'AgnyRon' }));
  if (o.type === 'perm' || o.type === 'permAll') {
    const all = o.type === 'permAll';
    const done = how => { if (all) FEATS.forEach(f => grant(f, how)); else grant(o.feat, how); S.ov = null; render(); if (o.res) o.res(how !== 'never'); };
    return wrap(h('h3', { text: all ? t('permAll') : t('permAsk') + ' ' + t('f_' + o.feat) + '?' }),
      h('div', { class: 'stack' }, h('button', { class: 'btn pri', text: t('always'), onclick: () => done('always') }), h('button', { class: 'btn', text: t('once'), onclick: () => done('once') }), h('button', { class: 'btn', text: t('never'), onclick: () => done('never') })));
  }
  if (o.type === 'clear') return wrap(h('h3', { text: t('confirmClear') }), h('div', { class: 'stack' },
    h('button', { class: 'btn pri', text: t('yes'), onclick: () => { S.chats = []; S.cur = null; S.module = 'auto'; S.side = false; S.pending = null; LS.del('agny.chats'); S.ov = null; render(); } }), h('button', { class: 'btn', text: t('cancel'), onclick: close })));
  if (o.type === 'del') return wrap(h('h3', { text: t('confirmDel') }), h('div', { class: 'stack' },
    h('button', { class: 'btn pri', text: t('del'), onclick: () => { S.chats = S.chats.filter(c => c.id !== o.id); if (S.cur === o.id) { S.cur = null; S.module = 'auto'; S.side = false; S.pending = null; } save(); S.ov = null; render(); } }), h('button', { class: 'btn', text: t('cancel'), onclick: close })));
  if (o.type === 'rename') {
    const c = S.chats.find(x => x.id === o.id); const i = h('input', { class: 't', type: 'text', maxlength: '40', value: c ? c.title : '' });
    return wrap(h('h3', { text: t('renameT') }), i, h('div', { class: 'stack' }, h('button', { class: 'btn pri', text: t('save'), onclick: () => { const v = i.value.trim().slice(0, 40); if (c && v) { c.title = v; save(); } S.ov = null; render(); } }), h('button', { class: 'btn', text: t('cancel'), onclick: close })));
  }
  if (o.type === 'install') {
    const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
    return wrap(h('h3', { text: t('installT') }),
      h('p', { text: inFrame ? t('howFrame') : (DEV === 'ios' ? t('howIos') : t('howOther')) }),
      inFrame ? h('a', { class: 'btn pri block', href: '/', target: '_blank', rel: 'noopener noreferrer', text: t('openNewTab') }) : null,
      h('button', { class: 'btn ' + (inFrame ? '' : 'pri ') + 'block', text: t('close'), onclick: close }));
  }
  if (o.type === 'fb') {
    const ta = h('textarea', { maxlength: '500', placeholder: t('fbCom'), 'aria-label': t('fbCom'), oninput: e => { o.comment = e.target.value; } });
    ta.value = o.comment || '';
    const sendBtn = h('button', { class: 'btn pri', text: o.sending ? t('fbSending') : t('fbSend'), disabled: !!o.sending, onclick: async () => {
      if (!o.rating) { toast(t('fbRate')); return; }
      o.sending = true; render();
      const entry = { rating: o.rating, comment: (o.comment || '').slice(0, 500), lang: S.ui, t: Date.now() };
      const r = await jpost('/api/feedback', entry);
      if (r.json && r.json.ok) {
        const saved = LS.get('agny.fb', []);
        if (Array.isArray(saved)) { saved.unshift(entry); LS.set('agny.fb', saved.slice(0, 20)); }
      }
      S.ov = null; render(); toast(r.json && r.json.ok ? t('fbThanks') : t('fbErr'));
    } });
    return wrap(h('h3', { text: t('fbT') }), h('div', { text: t('fbRate') }), h('div', { class: 'stars' }, [1, 2, 3, 4, 5].map(n => h('button', { class: n <= o.rating ? 'on' : '', 'aria-label': n + ' / 5', text: '★', onclick: () => { o.rating = n; render(); } }))), ta,
      h('div', { class: 'stack' }, sendBtn, h('button', { class: 'btn', text: t('cancel'), onclick: close })));
  }
  if (o.type === 'camera') { if (!o.el) o.el = cameraView(close); return o.el; }
  if (o.type === 'mic') { if (!o.el) o.el = audioRecView(close); return o.el; }
  return null;
}
function isInFrame() {
  try { return window.self !== window.top; } catch (e) { return true; }
}
function cameraView(close) {
  const v = h('video', { autoplay: true, playsinline: true, muted: true }); v.muted = true;
  const msg = h('p', { class: 'sub hidden', text: '' });
  const st = { stream: null, rec: null, chunks: [], tm: null, facing: 'environment' };
  const stop = () => { clearTimeout(st.tm); if (st.stream) { st.stream.getTracks().forEach(x => x.stop()); st.stream = null; } };
  const done = () => { stop(); close(); };
  const wantVideo = S.module === 'video' || S.module === 'auto', wantPhoto = S.module !== 'video';
  const bRec = h('button', { class: 'btn', text: t('rec'), disabled: true });
  const bPhoto = h('button', { class: 'btn pri', text: t('photo'), disabled: true });
  const bSwitch = h('button', { class: 'btn', text: t('camSwitch'), disabled: true });
  const bPick = h('button', { class: 'btn pri hidden', text: t('camPick') });
  const bTab = h('a', { class: 'btn hidden', href: '/', target: '_blank', rel: 'noopener noreferrer', text: t('openNewTab') });

  const enableControls = () => {
    if (!st.stream || st.rec) return;
    bPhoto.disabled = false; bRec.disabled = false; bSwitch.disabled = false;
  };
  const showBlocked = () => {
    v.classList.add('hidden');
    msg.textContent = isInFrame() ? t('camFrameBlocked') : t('camDenied');
    msg.classList.remove('hidden');
    bPick.classList.remove('hidden');
    if (isInFrame()) bTab.classList.remove('hidden');
  };

  bPick.addEventListener('click', () => {
    const f = h('input', { type: 'file', accept: S.module === 'video' ? 'video/*' : (S.module === 'image' ? 'image/*' : 'image/*,video/*'), capture: 'environment', class: 'hidden' });
    f.addEventListener('change', () => { const file = f.files && f.files[0]; f.remove(); done(); if (file) stageFile(file); });
    document.body.append(f); f.click();
  });

  v.addEventListener('loadedmetadata', enableControls);
  v.addEventListener('canplay', enableControls);
  v.addEventListener('playing', enableControls);

  async function startStream() {
    stop();
    bPhoto.disabled = true; bRec.disabled = true; bSwitch.disabled = true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showBlocked(); return;
    }
    let s = null;
    try {
      s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: st.facing } }, audio: wantVideo });
    } catch (e) {
      try { s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
      catch (e2) { s = null; }
    }
    if (!s) { showBlocked(); return; }
    st.stream = s; v.srcObject = s; v.play().catch(() => {});
    setTimeout(enableControls, 250);
  }
  startStream();

  bSwitch.addEventListener('click', () => {
    if (st.rec) return;
    st.facing = st.facing === 'environment' ? 'user' : 'environment';
    startStream();
  });
  bPhoto.addEventListener('click', () => {
    const w = v.videoWidth || 1280, hgt = v.videoHeight || 720;
    const c = document.createElement('canvas'); c.width = w; c.height = hgt; c.getContext('2d').drawImage(v, 0, 0, w, hgt);
    c.toBlob(b => { done(); if (b) stageFile(new File([b], 'camera_' + Date.now() + '.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.92);
  });
  bRec.addEventListener('click', () => {
    if (st.rec) { st.rec.stop(); return; }
    if (!st.stream || typeof MediaRecorder === 'undefined') return toast(t('camDenied'));
    const mt = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    st.chunks = [];
    st.rec = new MediaRecorder(st.stream, mt ? { mimeType: mt } : undefined);
    st.rec.ondataavailable = e => { if (e.data && e.data.size) st.chunks.push(e.data); };
    st.rec.onstop = () => { const type = (st.rec.mimeType || 'video/webm').split(';')[0]; const b = new Blob(st.chunks, { type }); done(); stageFile(new File([b], 'camera_' + Date.now() + (type.includes('mp4') ? '.mp4' : '.webm'), { type })); };
    st.rec.start(); bRec.textContent = t('stop'); bPhoto.disabled = true; bSwitch.disabled = true;
    st.tm = setTimeout(() => { if (st.rec && st.rec.state === 'recording') st.rec.stop(); }, 30000);
  });
  return h('div', { class: 'ov', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'card cam' }, v, msg,
    h('div', { class: 'rowb' }, wantPhoto ? bPhoto : null, wantVideo ? bRec : null, bSwitch, bTab, bPick, h('button', { class: 'btn', text: t('cancel'), onclick: done }))));
}
function audioRecView(close) {
  const status = h('p', { class: 'sub', text: t('micReady') });
  const timer = h('h1', { text: '00:00' });
  const bRec = h('button', { class: 'btn pri', text: t('recStart'), disabled: true });
  const bPick = h('button', { class: 'btn hidden', text: t('files') });
  const bTab = h('a', { class: 'btn pri hidden', href: '/', target: '_blank', rel: 'noopener noreferrer', text: t('openNewTab') });
  const st = { stream: null, rec: null, chunks: [], sec: 0, iv: null, tm: null };
  const stopTracks = () => { clearInterval(st.iv); clearTimeout(st.tm); if (st.stream) { st.stream.getTracks().forEach(x => x.stop()); st.stream = null; } };
  const done = () => { stopTracks(); close(); };
  const showMicBlocked = () => {
    status.textContent = isInFrame() ? t('camFrameBlocked') : t('camDenied');
    bRec.classList.add('hidden');
    bPick.classList.remove('hidden');
    if (isInFrame()) bTab.classList.remove('hidden');
  };

  bPick.addEventListener('click', () => {
    const f = h('input', { type: 'file', accept: 'audio/*', capture: 'microphone', class: 'hidden' });
    f.addEventListener('change', () => { const file = f.files && f.files[0]; f.remove(); done(); if (file) stageFile(file); });
    document.body.append(f); f.click();
  });

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
    showMicBlocked();
  } else {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
      st.stream = s; bRec.disabled = false;
    }).catch(showMicBlocked);
  }

  bRec.addEventListener('click', () => {
    if (st.rec) { st.rec.stop(); return; }
    if (!st.stream) return;
    const mt = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    const opts = mt ? { mimeType: mt, audioBitsPerSecond: 128000 } : { audioBitsPerSecond: 128000 };
    st.chunks = []; st.sec = 0;
    try { st.rec = new MediaRecorder(st.stream, opts); } catch (e) { st.rec = new MediaRecorder(st.stream, mt ? { mimeType: mt } : undefined); }
    st.rec.ondataavailable = e => { if (e.data && e.data.size) st.chunks.push(e.data); };
    st.rec.onstop = () => {
      const rawType = (st.rec.mimeType || 'audio/webm').split(';')[0];
      const type = rawType.startsWith('video/') ? 'audio/webm' : rawType;
      const ext = type.includes('mp4') ? '.m4a' : (type.includes('ogg') ? '.ogg' : '.webm');
      const b = new Blob(st.chunks, { type });
      done();
      stageFile(new File([b], 'voice_' + Date.now() + ext, { type }));
    };
    st.rec.start();
    bRec.textContent = t('recStopScan');
    st.iv = setInterval(() => { st.sec++; timer.textContent = '00:' + String(st.sec).padStart(2, '0'); }, 1000);
    st.tm = setTimeout(() => { if (st.rec && st.rec.state === 'recording') st.rec.stop(); }, 30000);
  });

  return h('div', { class: 'ov', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'card' }, h('h3', { text: t('recAudio') }), timer, status,
      h('div', { class: 'stack' }, bRec, bTab, bPick, h('button', { class: 'btn', text: t('cancel'), onclick: done }))));
}
function view() {
  if (S.stage === 'splash') return splashView();
  if (S.stage === 'terms') return termsView();
  if (S.stage === 'login') return loginView();
  return appView();
}
function render() {
  const app = $('#app'); if (!app) return;
  const old = $('.txt'); if (old) S.draft = old.value;
  const root = h('div', { class: 'root' }, view(), S.ov ? overlay() : null, S.toast ? h('div', { class: 'toast', role: 'status', text: S.toast }) : null);
  app.replaceChildren(root);
  const tx = $('.txt'); if (tx) tx.value = S.draft || '';
  if (S.scrollBottom) { const c = $('.content'); if (c) c.scrollTop = c.scrollHeight; S.scrollBottom = false; }
  document.documentElement.dataset.theme = S.theme; document.documentElement.lang = S.ui === 'hindi' ? 'hi' : 'en';
}
document.addEventListener('click', e => { if (S.menu && !e.target.closest('.pop-menu,[data-menu]')) { S.menu = null; render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.stage === 'app') ping(); });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
document.documentElement.dataset.theme = S.theme;
render();
setTimeout(() => { S.stage = 'terms'; render(); }, 3000);
