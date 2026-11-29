import { PERMISSIONS } from "@/lib/constants";
import {
  academicTermsQueryOptions,
  academicYearsQueryOptions,
  classLevelsQueryOptions,
  sectionsQueryOptions,
  subjectsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { EMPTY_ROWS, optionFromName, useHasPermission } from "./academics-utils";

export function useAcademicsContextBar() {
  const [selectedYearId, setSelectedYearId] = useState<string>();
  const [selectedTermId, setSelectedTermId] = useState<string>();

  const canReadAcademics = useHasPermission(PERMISSIONS.VIEW_ACADEMICS);
  const canYears = useHasPermission(PERMISSIONS.MANAGE_ACADEMIC_YEARS);
  const canTerms = useHasPermission(PERMISSIONS.MANAGE_ACADEMIC_TERMS);
  const canLevels = useHasPermission(PERMISSIONS.MANAGE_CLASS_LEVELS);
  const canSections = useHasPermission(PERMISSIONS.MANAGE_SECTIONS);
  const canSubjects = useHasPermission(PERMISSIONS.MANAGE_SUBJECTS);
  const canEnrollments = useHasPermission(PERMISSIONS.MANAGE_ENROLLMENTS);
  const canAssignments = useHasPermission(
    PERMISSIONS.MANAGE_TEACHER_ASSIGNMENTS,
  );

  const enabledBase =
    canReadAcademics ||
    canYears ||
    canTerms ||
    canLevels ||
    canSections ||
    canSubjects ||
    canEnrollments ||
    canAssignments;

  const yearsQuery = useQuery({
    ...academicYearsQueryOptions(),
    enabled: enabledBase,
  });
  const years = useMemo(() => yearsQuery.data ?? EMPTY_ROWS, [yearsQuery.data]);
  const defaultYearId =
    years.find((year) => year.isCurrent)?.id ?? years[0]?.id;
  const effectiveYearId = selectedYearId ?? defaultYearId;

  const termsQuery = useQuery({
    ...academicTermsQueryOptions(effectiveYearId),
    enabled: enabledBase && Boolean(effectiveYearId),
  });
  const levelsQuery = useQuery({
    ...classLevelsQueryOptions(),
    enabled: enabledBase,
  });
  const allSectionsQuery = useQuery({
    ...sectionsQueryOptions(),
    enabled: enabledBase,
  });
  const subjectsQuery = useQuery({
    ...subjectsQueryOptions(),
    enabled: enabledBase,
  });

  const terms = useMemo(() => termsQuery.data ?? EMPTY_ROWS, [termsQuery.data]);
  const levels = useMemo(
    () => levelsQuery.data ?? EMPTY_ROWS,
    [levelsQuery.data],
  );
  const allSections = useMemo(
    () => allSectionsQuery.data ?? EMPTY_ROWS,
    [allSectionsQuery.data],
  );
  const subjects = useMemo(
    () => subjectsQuery.data ?? EMPTY_ROWS,
    [subjectsQuery.data],
  );

  const yearOptions = years.map((year) => ({
    value: year.id,
    label: year.isCurrent ? `${year.name} (Current)` : year.name,
  }));
  const termOptions = terms.map(optionFromName);
  const levelOptions = levels.map(optionFromName);

  const selectedYear = years.find((year) => year.id === effectiveYearId);

  return {
    selectedYearId,
    setSelectedYearId,
    selectedTermId,
    setSelectedTermId,
    effectiveYearId,
    years,
    terms,
    levels,
    allSections,
    subjects,
    yearOptions,
    termOptions,
    levelOptions,
    selectedYear,
    canYears,
    canTerms,
    canLevels,
    canSections,
    canSubjects,
    canEnrollments,
    canAssignments,
    canReadAcademics,
  };
}
