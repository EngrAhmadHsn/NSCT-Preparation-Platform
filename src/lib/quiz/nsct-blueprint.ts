import rules from '../../../content-src/exam-blueprint.json' with { type: 'json' };

const paper = rules.exam.parts.find(p => p.id === 'A')!;
export const partA = {
  min: paper.questionCount!.min, max: paper.questionCount!.max, defaultCount: rules.practiceDefaults.partACount, minutes: paper.minutes,
  questionsPerReview: rules.practiceDefaults.questionsPerArtifactReview,
  sectionIShare: rules.sectionI.weightOfPartA, sectionIIShare: rules.sectionII.weightOfPartA,
  coreCount: rules.sectionI.courseCount, domainCount: rules.sectionII.courseCount,
};

export const mockModes = {
  mini_20: { count: 20, minutes: 20, coreCount: 15, domainCount: 5 },
  full: { count: partA.defaultCount, minutes: partA.minutes, coreCount: Math.round(partA.defaultCount * partA.sectionIShare), domainCount: partA.defaultCount - Math.round(partA.defaultCount * partA.sectionIShare) },
} as const;
export const bloomLevels = rules.cognitiveLevels.map(row => row.level);
export const gaTags = rules.graduateAttributes.map(row => row.id);
export const competencies = rules.competencies;
export const languages = rules.exam.codeLanguages;
export const standardAssumptions = rules.exam.standardAssumptions;
export const attributes = rules.graduateAttributes;
export const itemGuidance = [rules.artifactReview, ...rules.questionWritingGuidelines, ...standardAssumptions];
export const matrix = rules.blueprintMatrix.flatMap(row =>
  Object.entries(row).flatMap(([gaTag, share]) => gaTags.includes(gaTag) && typeof share === 'number' && share > 0
    ? [{ bloomLevel: row.level, gaTag, share }] : []));
