export type OnboardingStepKey =
  | "admission_number"
  | "academic_year"
  | "academic_term"
  | "class_levels";

export type OnboardingState = {
  showWizard: boolean;
  complete: boolean;
  nextStep: OnboardingStepKey | null;
};

export type OnboardingChecklistStep = {
  key: OnboardingStepKey;
  label: string;
  complete: boolean;
  count: number;
};

export type OnboardingChecklist = {
  steps: OnboardingChecklistStep[];
  complete: boolean;
  nextStep: OnboardingChecklistStep | null;
};

export function onboardingFromChecklist(
  checklist: OnboardingChecklist,
): OnboardingState {
  return {
    showWizard: !checklist.complete,
    complete: checklist.complete,
    nextStep: checklist.nextStep?.key ?? null,
  };
}
