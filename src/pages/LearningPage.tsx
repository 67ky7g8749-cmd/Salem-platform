import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Droplets,
  Eye,
  Hand,
  Heart,
  HelpCircle,
  LayoutGrid,
  MessageSquare,
  Mic,
  MicOff,
  Pencil,
  Play,
  Plus,
  Smile,
  Square,
  Sun,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useSalem } from '../context/SalemContext';
import { simplifyArabicInstruction } from '../services/analysisEngine';
import {
  ActivityStep,
  LearningActivity,
  SUPPORT_DOMAIN_LABELS,
  SupportDomain,
} from '../types';
import {
  Button,
  ConfirmDialog,
  FieldLabel,
  Modal,
  PageHeader,
  Panel,
  inputClassName,
} from '../components/common/UI';

type LearningTab = 'tts' | 'stt' | 'simplify' | 'symbols' | 'activities';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const AAC_SYMBOLS = [
  { id: 's1', category: 'احتياجات', label: 'أريد ماء', icon: Droplets },
  { id: 's2', category: 'احتياجات', label: 'أحتاج مساعدة', icon: HelpCircle },
  { id: 's3', category: 'احتياجات', label: 'أريد استراحة', icon: Sun },
  { id: 's4', category: 'تفاعل', label: 'أفهم الشرح', icon: CheckCircle2 },
  { id: 's5', category: 'تفاعل', label: 'أرفع يدي', icon: Hand },
  { id: 's6', category: 'تفاعل', label: 'أريد القراءة', icon: BookOpen },
  { id: 's7', category: 'مشاعر', label: 'أنا سعيد', icon: Smile },
  { id: 's8', category: 'مشاعر', label: 'شكراً لك', icon: Heart },
  { id: 's9', category: 'تواصل', label: 'استمع إليّ', icon: Volume2 },
  { id: 's10', category: 'تواصل', label: 'أريد أن أرى', icon: Eye },
  { id: 's11', category: 'تواصل', label: 'تحدث ببطء', icon: MessageSquare },
  { id: 's12', category: 'أنشطة', label: 'أنهيت النشاط', icon: Check },
];

const QUICK_PHRASES = [
  'مرحباً، اليوم سنتعلم درساً جديداً بخطوات سهلة وواضحة.',
  'إذا احتجت إلى مساعدة أو وقت إضافي، ارفع يدك أو استخدم لوحة الرموز.',
  'الخطوة الأولى: افتح الكتاب على الصفحة العاشرة واقرأ العنوان فقط.',
  'أحسنت! عملك منظم ورائع.',
];

export const LearningPage: React.FC = () => {
  const { activities, addActivity, updateActivity, deleteActivity, notify } = useSalem();
  const [activeTab, setActiveTab] = useState<LearningTab>('tts');

  // TTS state
  const [ttsText, setTtsText] = useState(QUICK_PHRASES[0]);
  const [ttsRate, setTtsRate] = useState(0.95);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);

  // STT state
  const [sttTranscript, setSttTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [sttSupported, setSttSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Simplifier state
  const [rawInstruction, setRawInstruction] = useState(
    'يرجى منكم الاطلاع على الفقرة الأولى في كتاب العلوم، ثم القيام باستخلاص الفكرة الرئيسية وتدوينها في الدفتر بصورة دقيقة قبل أن تنتقلوا إلى المشاركة في المناقشة الجماعية مع زملائكم.'
  );
  const [simplifiedSteps, setSimplifiedSteps] = useState<string[]>(() =>
    simplifyArabicInstruction(
      'يرجى منكم الاطلاع على الفقرة الأولى في كتاب العلوم، ثم القيام باستخلاص الفكرة الرئيسية وتدوينها في الدفتر بصورة دقيقة قبل أن تنتقلوا إلى المشاركة في المناقشة الجماعية مع زملائكم.'
    )
  );

  // AAC Symbols state
  const [symbolSentence, setSymbolSentence] = useState<string[]>(['أحتاج مساعدة']);
  const [symbolCat, setSymbolCat] = useState('الكل');

  // Activities state
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<LearningActivity | null>(null);
  const [previewActivity, setPreviewActivity] = useState<LearningActivity | null>(null);
  const [previewStepIdx, setPreviewStepIdx] = useState(0);
  const [deletingActivity, setDeletingActivity] = useState<LearningActivity | null>(null);

  const [actForm, setActForm] = useState({
    title: '',
    subject: 'العلوم',
    targetGrade: 'الصف الرابع الابتدائي',
    supportDomain: 'learning' as SupportDomain,
    description: '',
    highContrast: true,
    largeText: true,
    audioHintEnabled: true,
    stepsText: 'الخطوة الأولى: اقرأ العنوان.\nالخطوة الثانية: اختر الإجابة المناسبة.',
  });

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSttSupported(false);
    }
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  const speakArabic = (text: string, rate = ttsRate) => {
    if (!text.trim()) return;
    if (!('speechSynthesis' in window)) {
      notify('المتصفح الحالي لا يدعم تحويل النص إلى صوت مباشرة.', 'warning');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const arabicVoice = voices.find((v) => v.lang.startsWith('ar'));
    if (arabicVoice) utterance.voice = arabicVoice;
    utterance.onstart = () => setTtsSpeaking(true);
    utterance.onend = () => setTtsSpeaking(false);
    utterance.onerror = () => setTtsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setTtsSpeaking(false);
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('ميزة التعرف الصوتي المباشر غير متاحة في هذا المتصفح، يمكنك استخدام الإدخال النصي أو النص التجريبي.', 'info');
      return;
    }
    try {
      const recognition = new SpeechRec();
      recognition.lang = 'ar-SA';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let full = '';
        for (let i = 0; i < event.results.length; i++) {
          full += event.results[i][0].transcript + ' ';
        }
        setSttTranscript(full.trim());
      };
      recognition.onerror = () => {
        setIsListening(false);
        notify('تعذر الوصول للميكروفون، يرجى التحقق من أذونات المتصفح.', 'warning');
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const handleSimplify = () => {
    const steps = simplifyArabicInstruction(rawInstruction);
    setSimplifiedSteps(steps);
    if (steps.length > 0) notify(`تم تبسيط التعليمات إلى ${steps.length} خطوات واضحة.`);
  };

  const openAddActivity = () => {
    setEditingActivity(null);
    setActForm({
      title: '',
      subject: 'مهارات التواصل',
      targetGrade: 'الصف الرابع الابتدائي',
      supportDomain: 'learning',
      description: '',
      highContrast: true,
      largeText: true,
      audioHintEnabled: true,
      stepsText: 'اقرأ السؤال بهدوء.\nاختر البطاقة الصحيحة.\nاضغط زر النطق للتأكد.',
    });
    setActivityModalOpen(true);
  };

  const openEditActivity = (act: LearningActivity) => {
    setEditingActivity(act);
    setActForm({
      title: act.title,
      subject: act.subject,
      targetGrade: act.targetGrade,
      supportDomain: act.supportDomain,
      description: act.description,
      highContrast: act.highContrast,
      largeText: act.largeText,
      audioHintEnabled: act.audioHintEnabled,
      stepsText: act.steps.map((s) => s.instruction).join('\n'),
    });
    setActivityModalOpen(true);
  };

  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actForm.title.trim()) return;
    const steps: ActivityStep[] = actForm.stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((instruction, i) => ({
        id: `step-${i + 1}`,
        instruction,
        visualCue: 'check',
      }));

    const payload = {
      title: actForm.title.trim(),
      subject: actForm.subject.trim() || 'عام',
      targetGrade: actForm.targetGrade,
      supportDomain: actForm.supportDomain,
      description: actForm.description.trim(),
      highContrast: actForm.highContrast,
      largeText: actForm.largeText,
      audioHintEnabled: actForm.audioHintEnabled,
      steps: steps.length > 0 ? steps : [{ id: 's1', instruction: 'ابدأ النشاط.', visualCue: 'check' }],
    };

    if (editingActivity) updateActivity(editingActivity.id, payload);
    else addActivity(payload);
    setActivityModalOpen(false);
  };

  const tabs: Array<{
    id: LearningTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'tts', label: 'تحويل النص إلى صوت', icon: Volume2 },
    { id: 'stt', label: 'تحويل الصوت إلى نص', icon: Mic },
    { id: 'simplify', label: 'تبسيط التعليمات', icon: Wand2 },
    { id: 'symbols', label: 'الرموز المرئية', icon: LayoutGrid },
    { id: 'activities', label: 'الأنشطة التعليمية', icon: BookOpen },
  ];

  const symbolCategories = ['الكل', ...Array.from(new Set(AAC_SYMBOLS.map((s) => s.category)))];

  return (
    <div className="space-y-6">
      <PageHeader
        title="التعلم والتواصل الشامل"
        subtitle="مجموعة أدوات عملية لدعم الفهم والتفاعل داخل الصف: القراءة الصوتية، الإملاء، تبسيط التعليمات، الرموز المرئية، والأنشطة المخصصة."
        actions={
          activeTab === 'activities' ? (
            <Button variant="primary" onClick={openAddActivity}>
              <Plus className="w-4 h-4" />
              <span>إنشاء نشاط مخصص</span>
            </Button>
          ) : undefined
        }
      />

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#e1e8ec]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#0e9f9a] text-[#0b4f6c]'
                  : 'border-transparent text-[#5b747e] hover:text-[#0b2a36]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Text-to-Speech */}
      {activeTab === 'tts' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Panel className="p-6 lg:col-span-2 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#0b2a36]">قارئ النصوص العربي (TTS)</h2>
              <p className="text-xs text-[#5e7781] mt-1">
                اكتب أي تعليمة صفية أو فقرة تعليمية ليتم نطقها بصوت واضح وبسرعة قابلة للتعديل عبر المتصفح.
              </p>
            </div>
            <textarea
              rows={5}
              value={ttsText}
              onChange={(e) => setTtsText(e.target.value)}
              placeholder="اكتب النص العربي هنا..."
              className={`${inputClassName} text-base leading-relaxed`}
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#edf2f4]">
              <label className="flex items-center gap-3 text-xs text-[#4b636b]">
                <span>سرعة القراءة:</span>
                <input
                  type="range"
                  min={0.6}
                  max={1.3}
                  step={0.05}
                  value={ttsRate}
                  onChange={(e) => setTtsRate(Number(e.target.value))}
                  className="accent-[#0e9f9a] w-32"
                />
                <span className="font-mono tabular-nums font-semibold text-[#0b4f6c]">
                  {ttsRate.toFixed(2)}x
                </span>
              </label>

              <div className="flex items-center gap-2.5">
                {ttsSpeaking ? (
                  <Button variant="danger" onClick={stopSpeaking}>
                    <Square className="w-4 h-4" />
                    <span>إيقاف النطق</span>
                  </Button>
                ) : (
                  <Button variant="primary" onClick={() => speakArabic(ttsText)}>
                    <Volume2 className="w-4 h-4" />
                    <span>تشغيل الصوت</span>
                  </Button>
                )}
              </div>
            </div>
          </Panel>

          <Panel className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0b2a36]">عبارات صفية جاهزة</h3>
            <div className="space-y-2">
              {QUICK_PHRASES.map((phrase, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setTtsText(phrase);
                    speakArabic(phrase);
                  }}
                  className="w-full text-right p-3 rounded-lg border border-[#e3ecef] hover:border-[#0e9f9a] hover:bg-[#f5fbfa] text-xs text-[#1f3d48] leading-relaxed transition-colors cursor-pointer"
                >
                  {phrase}
                </button>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 2: Speech-to-Text */}
      {activeTab === 'stt' && (
        <Panel className="p-6 max-w-4xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0b2a36]">تحويل الصوت إلى نص (STT)</h2>
              <p className="text-xs text-[#5e7781] mt-1">
                تحدث باللغة العربية ليظهر الكلام مكتوباً لدعم الطلاب ذوي احتياجات الوصول السمعي أو لتدوين الملاحظات الصفية.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant={isListening ? 'danger' : 'accent'}
                onClick={toggleListening}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>إيقاف الاستماع</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>بدء التسجيل الصوتي</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {!sttSupported && (
            <div className="p-3.5 rounded-lg bg-[#fff8ed] border border-[#f5d59c] text-xs text-[#92400e]">
              متصفحك الحالي لا يدعم واجهة التعرف الصوتي التلقائي (Web Speech Recognition). يمكنك
              تجربة تحويل النص عبر المثال التجريبي أدناه أو استخدام متصفح Chrome/Edge.
            </div>
          )}

          <textarea
            rows={6}
            value={sttTranscript}
            onChange={(e) => setSttTranscript(e.target.value)}
            placeholder={
              isListening
                ? 'جاري الاستماع الآن... تحدث بوضوح باللغة العربية'
                : 'سيظهر النص المفرّغ هنا تلقائياً...'
            }
            className={`${inputClassName} text-base leading-relaxed`}
          />

          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setSttTranscript(
                    'اليوم سنبدأ تجربة بسيطة عن انتقال الضوء، يرجى متابعة الخطوات المعروضة على اللوحة ثم تدوين الملاحظة.'
                  )
                }
              >
                إدراج نص تجريبي
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSttTranscript('')}
                disabled={!sttTranscript}
              >
                مسح النص
              </Button>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={!sttTranscript}
              onClick={() => {
                setRawInstruction(sttTranscript);
                setSimplifiedSteps(simplifyArabicInstruction(sttTranscript));
                setActiveTab('simplify');
              }}
            >
              <span>إرسال لتبسيط التعليمات</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Panel>
      )}

      {/* TAB 3: Instruction Simplifier */}
      {activeTab === 'simplify' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Panel className="p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0b2a36]">التعليمات الأصلية</h2>
              <p className="text-xs text-[#5e7781] mt-1">
                ألصق أي تعليمات مطولة أو مركبة لتحويلها آلياً (عبر قواعد لغوية) إلى خطوات قصيرة مرقمة.
              </p>
            </div>
            <textarea
              rows={6}
              value={rawInstruction}
              onChange={(e) => setRawInstruction(e.target.value)}
              className={`${inputClassName} text-sm leading-relaxed`}
            />
            <div className="flex items-center justify-end gap-2">
              <Button variant="primary" onClick={handleSimplify}>
                <Wand2 className="w-4 h-4" />
                <span>تبسيط التعليمات</span>
              </Button>
            </div>
          </Panel>

          <Panel className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#0b2a36]">الخطوات المبسطة</h2>
                <p className="text-xs text-[#5e7781] mt-0.5">
                  مناسبة للعرض على السبورة أو طباعة بطاقات التوجيه الفردي
                </p>
              </div>
              {simplifiedSteps.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => speakArabic(simplifiedSteps.join(' '))}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>قراءة صوتية</span>
                </Button>
              )}
            </div>

            {simplifiedSteps.length === 0 ? (
              <p className="text-sm text-[#6d848d] py-8 text-center">
                أدخل نص التعليمات ثم اضغط "تبسيط التعليمات".
              </p>
            ) : (
              <ol className="space-y-3">
                {simplifiedSteps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 p-3.5 rounded-lg bg-[#f6fafb] border border-[#e3ecef]"
                  >
                    <span className="w-7 h-7 rounded-md bg-[#0b4f6c] text-white text-xs font-mono font-semibold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-base font-medium text-[#0b2a36] leading-relaxed flex-1">
                      {step}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakArabic(step)}
                      title="نطق الخطوة"
                      className="p-1.5 rounded-lg text-[#0e9f9a] hover:bg-[#e4f6f4] cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      )}

      {/* TAB 4: Visual Symbol Board (AAC) */}
      {activeTab === 'symbols' && (
        <div className="space-y-5">
          {/* Sentence Builder Strip */}
          <Panel className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0b2a36]">شريط بناء الجملة البصرية</h2>
                <p className="text-xs text-[#5e7781] mt-0.5">
                  اضغط على الرموز المرئية أدناه لتكوين عبارة ونطقها بصوت واضح
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSymbolSentence([])}
                  disabled={symbolSentence.length === 0}
                >
                  مسح الشريط
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={symbolSentence.length === 0}
                  onClick={() => speakArabic(symbolSentence.join('، '))}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>نطق العبارة</span>
                </Button>
              </div>
            </div>

            <div className="min-h-[64px] p-3 rounded-lg bg-[#f5f9fa] border border-[#d6e4ea] flex items-center flex-wrap gap-2">
              {symbolSentence.length === 0 ? (
                <span className="text-sm text-[#7b929c]">اختر رمزاً أو أكثر من اللوحة...</span>
              ) : (
                symbolSentence.map((word, idx) => (
                  <button
                    key={`${word}-${idx}`}
                    type="button"
                    onClick={() => setSymbolSentence((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b4f6c] text-white text-sm font-medium hover:bg-[#093c52] cursor-pointer"
                    title="اضغط للإزالة"
                  >
                    <span>{word}</span>
                    <span className="text-white/70 text-xs">×</span>
                  </button>
                ))
              )}
            </div>
          </Panel>

          {/* Category Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {symbolCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSymbolCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  symbolCat === cat
                    ? 'bg-[#0b4f6c] text-white'
                    : 'bg-white border border-[#dce5e9] text-[#425f6a] hover:bg-[#f1f6f8]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Symbols Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {AAC_SYMBOLS.filter((s) => symbolCat === 'الكل' || s.category === symbolCat).map(
              (symbol) => {
                const Icon = symbol.icon;
                return (
                  <button
                    key={symbol.id}
                    type="button"
                    onClick={() => {
                      setSymbolSentence((prev) => [...prev, symbol.label]);
                      speakArabic(symbol.label);
                    }}
                    className="bg-white border border-[#dce5e9] rounded-xl p-5 flex flex-col items-center justify-center gap-3 hover:border-[#0e9f9a] hover:bg-[#f3fbfa] transition-colors cursor-pointer group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#eff6f8] text-[#0b4f6c] group-hover:bg-[#0e9f9a] group-hover:text-white flex items-center justify-center transition-colors">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-sm font-semibold text-[#0b2a36] text-center">
                      {symbol.label}
                    </span>
                    <span className="text-[11px] text-[#758d97]">{symbol.category}</span>
                  </button>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Customizable Learning Activities */}
      {activeTab === 'activities' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {activities.map((activity) => (
            <Panel key={activity.id} className="p-5 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="text-xs text-[#647b85]">
                  <span>{activity.subject}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{activity.targetGrade}</span>
                </div>
                <h3 className="text-base font-semibold text-[#0b2a36]">{activity.title}</h3>
                <p className="text-xs text-[#4b636b] leading-relaxed">{activity.description}</p>
                <div className="text-xs text-[#0b4f6c] pt-1">
                  {SUPPORT_DOMAIN_LABELS[activity.supportDomain]}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono">{activity.steps.length} خطوات</span>
                  {activity.highContrast && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>تباين عالٍ</span>
                    </>
                  )}
                  {activity.largeText && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>خط كبير</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-[#edf2f4]">
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => {
                    setPreviewActivity(activity);
                    setPreviewStepIdx(0);
                  }}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>تشغيل النشاط</span>
                </Button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditActivity(activity)}
                    title="تعديل النشاط"
                    className="p-1.5 rounded-lg text-[#4b636b] hover:bg-[#edf4f7] hover:text-[#0b4f6c] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingActivity(activity)}
                    title="حذف النشاط"
                    className="p-1.5 rounded-lg text-[#758c96] hover:bg-[#fef2f2] hover:text-[#b91c1c] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}

      {/* Activity Runner / Preview Modal */}
      <Modal
        open={!!previewActivity}
        onClose={() => setPreviewActivity(null)}
        title={previewActivity?.title ?? ''}
        subtitle={
          previewActivity
            ? `${previewActivity.subject} · خطوة ${previewStepIdx + 1} من ${previewActivity.steps.length}`
            : undefined
        }
        size="lg"
      >
        {previewActivity && (
          <div className="space-y-6">
            <div
              className={`rounded-xl p-8 text-center border transition-colors ${
                previewActivity.highContrast
                  ? 'bg-[#072c3c] text-white border-[#072c3c]'
                  : 'bg-[#f4f8fa] text-[#0b2a36] border-[#d8e3e8]'
              }`}
            >
              <div
                className={`font-semibold leading-relaxed ${
                  previewActivity.largeText ? 'text-2xl' : 'text-lg'
                }`}
              >
                {previewActivity.steps[previewStepIdx]?.instruction}
              </div>
              {previewActivity.audioHintEnabled && (
                <div className="mt-6">
                  <Button
                    variant={previewActivity.highContrast ? 'accent' : 'primary'}
                    onClick={() =>
                      speakArabic(previewActivity.steps[previewStepIdx]?.instruction ?? '')
                    }
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>استمع إلى الخطوة</span>
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                disabled={previewStepIdx === 0}
                onClick={() => setPreviewStepIdx((i) => Math.max(0, i - 1))}
              >
                الخطوة السابقة
              </Button>
              <div className="flex items-center gap-1.5">
                {previewActivity.steps.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPreviewStepIdx(idx)}
                    aria-label={`الخطوة ${idx + 1}`}
                    className={`w-2.5 h-2.5 rounded-full cursor-pointer ${
                      idx === previewStepIdx ? 'bg-[#0e9f9a]' : 'bg-[#cbd8de]'
                    }`}
                  />
                ))}
              </div>
              {previewStepIdx < previewActivity.steps.length - 1 ? (
                <Button
                  variant="primary"
                  onClick={() =>
                    setPreviewStepIdx((i) =>
                      Math.min(previewActivity.steps.length - 1, i + 1)
                    )
                  }
                >
                  الخطوة التالية
                </Button>
              ) : (
                <Button variant="accent" onClick={() => setPreviewActivity(null)}>
                  إنهاء النشاط
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Activity Modal */}
      <Modal
        open={activityModalOpen}
        onClose={() => setActivityModalOpen(false)}
        title={editingActivity ? 'تعديل النشاط التعليمي' : 'إنشاء نشاط تعليمي قابل للتخصيص'}
        size="lg"
      >
        <form onSubmit={handleSaveActivity} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FieldLabel required>عنوان النشاط</FieldLabel>
              <input
                type="text"
                value={actForm.title}
                onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
                placeholder="مثال: تصنيف الأشكال الهندسية بالخطوات"
                className={inputClassName}
                required
              />
            </div>
            <div>
              <FieldLabel>المادة / المجال</FieldLabel>
              <input
                type="text"
                value={actForm.subject}
                onChange={(e) => setActForm({ ...actForm, subject: e.target.value })}
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel>الصف المستهدف</FieldLabel>
              <input
                type="text"
                value={actForm.targetGrade}
                onChange={(e) => setActForm({ ...actForm, targetGrade: e.target.value })}
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel>مجال الدعم الرئيسي</FieldLabel>
              <select
                value={actForm.supportDomain}
                onChange={(e) =>
                  setActForm({ ...actForm, supportDomain: e.target.value as SupportDomain })
                }
                className={inputClassName}
              >
                {(Object.keys(SUPPORT_DOMAIN_LABELS) as SupportDomain[]).map((d) => (
                  <option key={d} value={d}>
                    {SUPPORT_DOMAIN_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>وصف مختصر</FieldLabel>
              <input
                type="text"
                value={actForm.description}
                onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
                className={inputClassName}
              />
            </div>
          </div>

          <div>
            <FieldLabel>خطوات النشاط (خطوة واحدة في كل سطر)</FieldLabel>
            <textarea
              rows={4}
              value={actForm.stepsText}
              onChange={(e) => setActForm({ ...actForm, stepsText: e.target.value })}
              className={inputClassName}
            />
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-sm text-[#2c4a55]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={actForm.highContrast}
                onChange={(e) => setActForm({ ...actForm, highContrast: e.target.checked })}
                className="accent-[#0e9f9a] w-4 h-4"
              />
              <span>عرض بتباين ألوان مرتفع</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={actForm.largeText}
                onChange={(e) => setActForm({ ...actForm, largeText: e.target.checked })}
                className="accent-[#0e9f9a] w-4 h-4"
              />
              <span>تفعيل الخط المكبر</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={actForm.audioHintEnabled}
                onChange={(e) => setActForm({ ...actForm, audioHintEnabled: e.target.checked })}
                className="accent-[#0e9f9a] w-4 h-4"
              />
              <span>إتاحة القراءة الصوتية للخطوات</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#eaf0f3]">
            <Button variant="outline" onClick={() => setActivityModalOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              {editingActivity ? 'حفظ التعديلات' : 'إنشاء النشاط'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deletingActivity}
        onClose={() => setDeletingActivity(null)}
        onConfirm={() => deletingActivity && deleteActivity(deletingActivity.id)}
        title="حذف النشاط التعليمي"
        description={`هل تريد حذف النشاط "${deletingActivity?.title}"؟`}
      />
    </div>
  );
};
