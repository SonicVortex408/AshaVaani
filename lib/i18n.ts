export type Lang = 'hi' | 'mr' | 'bn' | 'ta';

export const LANGS: Record<Lang, { code: string; label: string; name: string }> = {
  hi: { code: 'hi-IN', label: 'हिन्दी', name: 'Hindi' },
  mr: { code: 'mr-IN', label: 'मराठी', name: 'Marathi' },
  bn: { code: 'bn-IN', label: 'বাংলা', name: 'Bengali' },
  ta: { code: 'ta-IN', label: 'தமிழ்', name: 'Tamil' },
};

type Phrases = {
  confirmQ: string;
  saved: string;
  highRisk: string;
  notClear: string;
  askDate: string;
  askName: string;
  askCategory: string;
  followups: (n: number, first: string) => string;
  noFollowups: string;
  updated: string;
};

export const SAY: Record<Lang, Phrases> = {
  hi: {
    confirmQ: 'सही है?',
    saved: 'सेव हो गया।',
    highRisk: 'यह हाई-रिस्क है। आज ही ए एन एम या पी एच सी को बताएं।',
    notClear: 'आवाज़ साफ़ नहीं आई, फिर से बोलिए।',
    askDate: 'फॉलो-अप की तारीख क्या है?',
    askName: 'मरीज़ का नाम क्या है?',
    askCategory: 'यह किस तरह की विज़िट है? गर्भावस्था, नवजात, टीका या टी बी?',
    followups: (n, f) => `आज ${n} फॉलो-अप हैं। पहला: ${f}.`,
    noFollowups: 'आज कोई फॉलो-अप नहीं है।',
    updated: 'बदल दिया।',
  },
  mr: {
    confirmQ: 'बरोबर आहे का?',
    saved: 'सेव्ह झाले.',
    highRisk: 'हे हाय-रिस्क आहे. आजच ए एन एम किंवा पी एच सी ला कळवा.',
    notClear: 'आवाज स्पष्ट आला नाही, पुन्हा बोला.',
    askDate: 'फॉलो-अपची तारीख काय आहे?',
    askName: 'रुग्णाचे नाव काय आहे?',
    askCategory: 'ही कोणत्या प्रकारची भेट आहे?',
    followups: (n, f) => `आज ${n} फॉलो-अप आहेत. पहिला: ${f}.`,
    noFollowups: 'आज कोणतेही फॉलो-अप नाही.',
    updated: 'बदलले.',
  },
  bn: {
    confirmQ: 'ঠিক আছে?',
    saved: 'সেভ হয়ে গেছে।',
    highRisk: 'এটি হাই-রিস্ক। আজই এ এন এম বা পি এইচ সি-কে জানান।',
    notClear: 'আওয়াজ পরিষ্কার আসেনি, আবার বলুন।',
    askDate: 'ফলো-আপের তারিখ কী?',
    askName: 'রোগীর নাম কী?',
    askCategory: 'এটা কোন ধরনের ভিজিট?',
    followups: (n, f) => `আজ ${n}টি ফলো-আপ আছে। প্রথম: ${f}.`,
    noFollowups: 'আজ কোনো ফলো-আপ নেই।',
    updated: 'বদলে দেওয়া হয়েছে।',
  },
  ta: {
    confirmQ: 'சரியா?',
    saved: 'சேமிக்கப்பட்டது.',
    highRisk: 'இது அதிக ஆபத்து. இன்றே ANM அல்லது PHC-க்கு தெரிவிக்கவும்.',
    notClear: 'குரல் தெளிவாக இல்லை, மீண்டும் சொல்லுங்கள்.',
    askDate: 'ஃபாலோ-அப் தேதி என்ன?',
    askName: 'நோயாளியின் பெயர் என்ன?',
    askCategory: 'இது எந்த வகையான வருகை?',
    followups: (n, f) => `இன்று ${n} ஃபாலோ-அப்கள் உள்ளன. முதலாவது: ${f}.`,
    noFollowups: 'இன்று ஃபாலோ-அப் இல்லை.',
    updated: 'மாற்றப்பட்டது.',
  },
};
