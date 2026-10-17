import {
  Alert,
  Box,
  Button,
  Flex,
  Modal,
  Skeleton,
  TextInput,
  Title,
  useComputedColorScheme,
  Group,
} from "@mantine/core";
import { useRequest } from "ahooks";
import React, { useMemo, useState } from "react";
import {
  ResourceList,
  ResourceListRow,
  ResourceListTitle,
} from "./resource-list";
import { loadList } from "../api/hooks";
import { useUser } from "../auth";
import useSet from "../hooks/useSet";
import { CategoryMetaData, ExamSelectedForDownload } from "../interfaces";
import {
  dlSelectedExams,
  filterMatches,
  mapExamsToExamType,
} from "../utils/category-utils";
import ExamTypeSection, { EmptyExamSection } from "./exam-type-section";
import { UploadPdfForm } from "./upload-pdf-card";
import { IconDownload, IconPlus, IconSearch } from "@tabler/icons-react";
import ShimmerButton from "./shimmer-button";

interface ExamListProps {
  metaData: CategoryMetaData;
  examCount: number;
  docCount: number;
}

const ExamListSkeleton = ({ rowCount }: { rowCount: number }) => {
  return (
    <>
      <Group align="center" mt="xl" mb="md">
        <Skeleton height={20} width={24} />
        <Skeleton height={24} width={150} />
      </Group>
      <ResourceList columns="auto 1fr auto auto auto">
        {Array.from({ length: rowCount }).map((_, i) => (
          <ResourceListRow key={i}>
            <Box pl={{ base: "sm", sm: "md" }}>
              <Skeleton height={20} width={24} />
            </Box>
            <ResourceListTitle direction="column">
              <Group gap="xs">
                <Skeleton height={24} width={180} />
                <Skeleton height={24} width={24} />
              </Group>
            </ResourceListTitle>
            <div />
            <Skeleton height={25} width={120} />
            <Group gap="xs">
              <Skeleton height={20} width={20} />
            </Group>
          </ResourceListRow>
        ))}
      </ResourceList>
    </>
  );
};

const ExamList: React.FC<ExamListProps> = ({
  metaData,
  examCount,
  docCount,
}) => {
  const {
    data,
    loading,
    error,
    run: reload,
  } = useRequest(() => loadList(metaData.slug), {
    refreshDeps: [metaData.slug],
    cacheKey: `exam-list-${metaData.slug}`,
  });
  const [filter, setFilter] = useState("");
  const { isCategoryAdmin } = useUser()!;
  const viewableExams = useMemo(
    () =>
      data
        ?.filter(exam => exam.public || isCategoryAdmin)
        .filter(exam => filterMatches(filter, exam.displayname)),
    [data, isCategoryAdmin, filter],
  );
  const examTypeMap = useMemo(
    () => (viewableExams ? mapExamsToExamType(viewableExams) : undefined),
    [viewableExams],
  );

  const [selected, onSelect, onDeselect] = useSet<string>();

  const getSelectedExams = (selected: Set<string>) => {
    const selectedExams: ExamSelectedForDownload[] = [];
    if (data === undefined) return selectedExams;

    for (const exam of data) {
      if (selected.has(exam.filename))
        selectedExams.push({
          filename: exam.filename,
          displayname: exam.displayname,
        });
    }
    return selectedExams;
  };

  const [formIsOpen, setFormIsOpen] = useState(false);

  const computedColorScheme = useComputedColorScheme("light");

  return (
    <>
      <Title order={2} mb="lg">
        Past Exams
      </Title>
      <Flex
        direction={{ base: "column", sm: "row" }}
        gap="sm"
        mt="sm"
        mb="lg"
        justify="space-between"
        align="center"
      >
        {/* Left group: Download + Missing Exams */}
        <Flex gap="sm" align="center">
          <ShimmerButton
            onClick={() => setFormIsOpen(true)}
            leftSection={<IconPlus />}
            color={computedColorScheme === "dark" ? "compsocMain" : "dark"}
            variant="outline"
          >
            Add new exam
          </ShimmerButton>
          <Button
            disabled={selected.size === 0}
            onClick={() => dlSelectedExams(getSelectedExams(selected))}
            leftSection={<IconDownload />}
          >
            Download selected exams
          </Button>
        </Flex>

        {/* Right: Filter */}
        <TextInput
          placeholder="Filter..."
          value={filter}
          onChange={e => setFilter(e.currentTarget.value)}
          leftSection={<IconSearch style={{ height: "15px", width: "15px" }} />}
        />
      </Flex>
      {error && <Alert color="red">{error.message}</Alert>}

      {loading ? (
        <ExamListSkeleton rowCount={examCount} />
      ) : (
        examTypeMap?.map(
          ([examtype, exams]) =>
            exams.length > 0 && (
              <ExamTypeSection
                examtype={examtype}
                exams={exams}
                key={examtype}
                selected={selected}
                onSelect={onSelect}
                onDeselect={onDeselect}
                reload={reload}
              />
            ),
        )
      )}
      {viewableExams?.length === 0 && <EmptyExamSection />}

      <Modal
        opened={formIsOpen}
        title="Upload a new exam PDF"
        onClose={() => setFormIsOpen(r => !r)}
      >
        <UploadPdfForm preChosenCategory={metaData.slug} />
      </Modal>
    </>
  );
};
export default ExamList;
