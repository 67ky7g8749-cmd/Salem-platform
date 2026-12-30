import {
  Barrier,
  Facility,
  Recommendation,
  RecommendationPriority,
  SUPPORT_DOMAIN_LABELS,
  Student,
  SupportDomain,
} from '../types';

/**
 * Calculates a facility's live readiness percentage (0-100)
 * based on its baseline architectural score and open/in-progress barriers.
 */
export function calculateFacilityReadiness(facility: Facility, barriers: Barrier[]): number {
  const facilityBarriers = barriers.filter((b) => b.facilityId === facility.id);
  let penalty = 0;

  for (const barrier of facilityBarriers) {
    if (barrier.status === 'resolved') continue;
    const statusFactor = barrier.status === 'in_progress' ? 0.55 : 1;
    if (barrier.severity === 'high') penalty += 16 * statusFactor;
    else if (barrier.severity === 'medium') penalty += 9 * statusFactor;
    else penalty += 4 * statusFactor;
  }

  return Math.max(20, Math.min(100, Math.round(facility.baseReadinessScore - penalty)));
}

/**
 * Generates simulated, rule-based recommendations comparing a student's
 * recorded support needs against current live school facilities and barriers.
 *
 * NOTE: This is explicitly a deterministic simulation engine for demonstration,
 * designed behind a clean interface so a real AI endpoint (e.g., Supabase Edge Function)
 * can be swapped in later without altering UI components.
 */
export function runRuleBasedAnalysisForStudent(
  student: Student,
  facilities: Facility[],
  barriers: Barrier[]
): Omit<Recommendation, 'id' | 'createdAt' | 'status'>[] {
  const relevantFacilities = facilities.filter((f) => {
    if (f.id === student.classroomId) return true;
    if (f.category === 'entrances' || f.category === 'restrooms') return true;
    if (student.supportDomains.includes('mobility') && (f.category === 'elevators_ramps' || f.category === 'corridors' || f.category === 'labs')) {
      return true;
    }
    if (student.supportDomains.includes('sensory') && (f.category === 'corridors' || f.category === 'elevators_ramps')) {
      return true;
    }
    if (student.supportDomains.includes('learning') && f.category === 'labs') {
      return true;
    }
    return false;
  });

  const relevantFacilityIds = new Set(relevantFacilities.map((f) => f.id));

  const matchedOpenBarriers = barriers.filter(
    (b) =>
      b.status !== 'resolved' &&
      relevantFacilityIds.has(b.facilityId) &&
      student.supportDomains.includes(b.domain)
  );

  // If barriers match, group by highest priority / domain combinations
  if (matchedOpenBarriers.length > 0) {
    const highBarriers = matchedOpenBarriers.filter((b) => b.severity === 'high');
    const mediumBarriers = matchedOpenBarriers.filter((b) => b.severity === 'medium');
    const lowBarriers = matchedOpenBarriers.filter((b) => b.severity === 'low');

    const results: Omit<Recommendation, 'id' | 'createdAt' | 'status'>[] = [];

    const buildRec = (
      group: Barrier[],
      priority: RecommendationPriority,
      titlePrefix: string
    ) => {
      const fIds = Array.from(new Set(group.map((b) => b.facilityId)));
      const bIds = group.map((b) => b.id);
      const domains = Array.from(new Set(group.map((b) => b.domain)));
      const fNames = fIds
        .map((id) => facilities.find((f) => f.id === id)?.name)
        .filter(Boolean)
        .join('، ');
      const domainNames = domains.map((d) => SUPPORT_DOMAIN_LABELS[d]).join(' و');

      const suggestions: string[] = [];
      for (const b of group) {
        if (b.domain === 'mobility') {
          suggestions.push(`معالجة عائق "${b.title}" في (${b.location}) لضمان حركة مستقلة وآمنة.`);
        } else if (b.domain === 'sensory') {
          suggestions.push(`تهيئة التباين البصري أو العزل الصوتي المرتبط بـ "${b.title}" في (${b.location}).`);
        } else if (b.domain === 'communication') {
          suggestions.push(`توفير بطاقات تواصل أو جداول مصورة لمعالجة "${b.title}" في (${b.location}).`);
        } else {
          suggestions.push(`تبسيط التعليمات وتكبير الخطوط لمعالجة "${b.title}" في (${b.location}).`);
        }
      }

      if (student.requiredAccommodations.length > 0) {
        suggestions.push(`التحقق من استمرار توفير التسهيل المسجل: "${student.requiredAccommodations[0]}".`);
      }

      results.push({
        studentId: student.id,
        facilityIds: fIds,
        barrierIds: bIds,
        title: `${titlePrefix} في ${fNames}`,
        priority,
        suggestedAccommodations: suggestions,
        rationale: `كشفت قواعد المطابقة التجريبية عن ${group.length} ${
          group.length === 1 ? 'عائق مفتوح' : 'عوائق مفتوحة'
        } ضمن مجالات (${domainNames}) داخل المرافق المرتبطة بملف ${student.name} (${student.code}).`,
        matchedDomains: domains,
        source: 'simulation_rule',
      });
    };

    if (highBarriers.length > 0) {
      buildRec(highBarriers, 'high', 'معالجة عاجلة لعوائق الوصول');
    }
    if (mediumBarriers.length > 0) {
      buildRec(mediumBarriers, 'medium', 'تحسين التسهيلات وتخفيف العوائق');
    }
    if (lowBarriers.length > 0 && highBarriers.length === 0 && mediumBarriers.length === 0) {
      buildRec(lowBarriers, 'low', 'ترقية إرشادية للبيئة التعليمية');
    }

    return results;
  }

  // No open barriers match — provide proactive maintenance recommendation
  const classroom = facilities.find((f) => f.id === student.classroomId);
  return [
    {
      studentId: student.id,
      facilityIds: classroom ? [classroom.id] : relevantFacilities.slice(0, 1).map((f) => f.id),
      barrierIds: [],
      title: `الحفاظ على جاهزية البيئة الحالية ودعم ${student.name}`,
      priority: 'low',
      suggestedAccommodations:
        student.requiredAccommodations.length > 0
          ? student.requiredAccommodations.map((acc) => `متابعة التزام الفريق التعليمي بتوفير: ${acc}.`)
          : ['إجراء مراجعة دورية شهرية لمرافق الطالب لضمان استمرارية الجاهزية.'],
      rationale: `لا توجد عوائق مفتوحة حالياً تتعارض مباشرة مع مجالات الدعم المسجلة للطالب (${student.supportDomains
        .map((d) => SUPPORT_DOMAIN_LABELS[d])
        .join('، ')}). يُوصى بالمتابعة الوقائية.`,
      matchedDomains: student.supportDomains,
      source: 'simulation_rule',
    },
  ];
}

/**
 * Simple rule-based Arabic instruction simplifier for Learning & Communication page.
 */
export function simplifyArabicInstruction(rawText: string): string[] {
  const cleaned = rawText
    .replace(/\r/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  // Split by punctuation or connecting phrases common in Arabic school instructions
  const rawParts = cleaned
    .split(/(?:[،؛.\n]+|\s+ثم\s+|\s+بعد ذلك\s+|\s+وبعدها\s+|\s+قبل أن\s+|\s+أولاً\s+|\s+ثانياً\s+|\s+ثالثاً\s+)/)
    .map((p) => p.trim())
    .filter((p) => p.length > 2);

  const wordReplacements: Array<[RegExp, string]> = [
    [/القيام ب/g, ''],
    [/قم ب/g, ''],
    [/يرجى منكم/g, ''],
    [/ينبغي عليك أن/g, ''],
    [/يجب أن تقوم ب/g, ''],
    [/تدوين/g, 'كتابة'],
    [/الاطلاع على/g, 'قراءة'],
    [/استخلاص/g, 'استخراج'],
    [/بصورة دقيقة/g, 'بدقة'],
    [/بالاستعانة ب/g, 'باستخدام '],
    [/التأكد من/g, 'تأكد من'],
    [/الانتقال إلى/g, 'اذهب إلى'],
    [/المشاركة في/g, 'شارك في'],
  ];

  const steps = rawParts.map((part) => {
    let simple = part;
    for (const [pattern, replacement] of wordReplacements) {
      simple = simple.replace(pattern, replacement);
    }
    simple = simple.replace(/\s+/g, ' ').trim();
    // Ensure it ends cleanly
    if (simple && !simple.endsWith('.')) simple += '.';
    return simple;
  });

  // If still one long sentence, split gently by word count
  if (steps.length === 1 && steps[0].split(' ').length > 12) {
    const words = steps[0].replace(/\.$/, '').split(' ');
    const chunked: string[] = [];
    for (let i = 0; i < words.length; i += 7) {
      chunked.push(words.slice(i, i + 7).join(' ') + '.');
    }
    return chunked;
  }

  return steps.slice(0, 8);
}

/**
 * Helper to derive student's active support domains from text fields.
 */
export function inferSupportDomainsFromFields(fields: {
  mobilityNeeds: string;
  communicationNeeds: string;
  sensoryNeeds: string;
  learningNeeds: string;
}): SupportDomain[] {
  const isMeaningful = (val: string) => {
    const v = val.trim();
    if (!v) return false;
    const nonePhrases = ['لا توجد', 'لا يوجد', 'حركة مستقلة', 'تواصل طبيعي', 'طبيعي ومستقل', 'لا شيء', 'غير محدد'];
    return !nonePhrases.some((p) => v.includes(p) && v.length < 38);
  };

  const domains: SupportDomain[] = [];
  if (isMeaningful(fields.mobilityNeeds)) domains.push('mobility');
  if (isMeaningful(fields.communicationNeeds)) domains.push('communication');
  if (isMeaningful(fields.sensoryNeeds)) domains.push('sensory');
  if (isMeaningful(fields.learningNeeds)) domains.push('learning');

  return domains.length > 0 ? domains : ['learning'];
}
