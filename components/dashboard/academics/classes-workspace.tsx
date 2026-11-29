"use client";

import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import {
  useCreateAcademicStream,
  useCreateClassLevel,
  useCreateSection,
  useDeleteAcademicStream,
  useDeleteClassLevel,
  useDeleteSection,
  useUpdateAcademicStream,
  useUpdateClassLevel,
  useUpdateSection,
} from "@/store/serverstate/server/academics/mutation";
import { academicStreamsQueryOptions } from "@/store/serverstate/server/academics/queries";
import type {
  AcademicStream,
  ClassLevel,
  Section,
} from "@/store/serverstate/server/academics/types";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { App, Button, Form, Input, Modal, Select, Space } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useMemo, useState } from "react";
import {
  AcademicsContextBar,
  AcademicsListCard,
  AcademicsPageHeader,
  AcademicsPageShell,
  AcademicsPagination,
  AcademicsTableWrap,
  AcademicsTabs,
  PrimaryButton,
  useTablePage,
} from "./academics-list-ui";
import { ACADEMICS_PAGE_SIZE, paginateSlice } from "./academics-utils";
import { useAcademicsContextBar } from "./use-academics-context-bar";

const baseLevelColumns: ColumnsType<ClassLevel> = [
  {
    title: "Class level",
    dataIndex: "name",
    key: "name",
    render: (name: string) => (
      <span className="academics-page__cell-primary">{name}</span>
    ),
  },
];

const baseStreamColumns: ColumnsType<AcademicStream> = [
  {
    title: "Stream",
    dataIndex: "name",
    key: "name",
    render: (name: string) => (
      <span className="academics-page__cell-primary">{name}</span>
    ),
  },
  {
    title: "Code",
    dataIndex: "code",
    key: "code",
    render: (code: string | null | undefined) => (
      <span className="academics-page__cell-tabular">{code ?? "—"}</span>
    ),
  },
  {
    title: "Description",
    dataIndex: "description",
    key: "description",
    render: (description: string | null | undefined) => description ?? "—",
  },
];

function buildBaseSectionColumns(
  streams: AcademicStream[],
): ColumnsType<Section> {
  return [
    {
      title: "Section",
      dataIndex: "name",
      key: "name",
      render: (name: string) => (
        <span className="academics-page__cell-primary">{name}</span>
      ),
    },
    {
      title: "Stream",
      key: "stream",
      render: (_, row) =>
        row.stream?.name ??
        (row.streamId
          ? streams.find((stream) => stream.id === row.streamId)?.name
          : "No stream"),
    },
    {
      title: "Room",
      dataIndex: "roomNumber",
      key: "roomNumber",
      render: (room: string | undefined) => (
        <span className="academics-page__cell-tabular">{room ?? "—"}</span>
      ),
    },
  ];
}

export function ClassesWorkspace() {
  const { message, modal } = App.useApp();
  const ctx = useAcademicsContextBar();
  const [levelForm] = Form.useForm();
  const [streamForm] = Form.useForm();
  const [sectionForm] = Form.useForm();
  const [selectedClassLevelId, setSelectedClassLevelId] = useState<string>();
  const [activeTab, setActiveTab] = useState<"levels" | "streams" | "sections">(
    "levels",
  );
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [streamModalOpen, setStreamModalOpen] = useState(false);
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<ClassLevel | null>(null);
  const [editingStream, setEditingStream] = useState<AcademicStream | null>(
    null,
  );
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [tablePage, setTablePage] = useTablePage();

  const createLevel = useCreateClassLevel();
  const createStream = useCreateAcademicStream();
  const createSection = useCreateSection();
  const updateLevel = useUpdateClassLevel();
  const deleteLevel = useDeleteClassLevel();
  const updateStream = useUpdateAcademicStream();
  const deleteStream = useDeleteAcademicStream();
  const updateSection = useUpdateSection();
  const deleteSection = useDeleteSection();

  const streamsQuery = useQuery({
    ...academicStreamsQueryOptions(selectedClassLevelId),
    enabled: Boolean(selectedClassLevelId) && activeTab === "streams",
  });
  const streams = useMemo(
    () => streamsQuery.data ?? [],
    [streamsQuery.data],
  );

  const sectionFormClassLevelId = Form.useWatch<string | undefined>(
    "classLevelId",
    sectionForm,
  );
  const sectionStreamLevelId =
    sectionFormClassLevelId ?? selectedClassLevelId ?? editingSection?.classLevelId;
  const sectionStreamsQuery = useQuery({
    ...academicStreamsQueryOptions(sectionStreamLevelId),
    enabled: Boolean(sectionStreamLevelId) && sectionModalOpen,
  });
  const sectionStreamOptions = useMemo(
    () =>
      (sectionStreamsQuery.data ?? []).map((row) => ({
        value: row.id,
        label: row.name,
      })),
    [sectionStreamsQuery.data],
  );

  const sections = useMemo(
    () =>
      selectedClassLevelId
        ? ctx.allSections.filter(
            (row) => row.classLevelId === selectedClassLevelId,
          )
        : ctx.allSections,
    [ctx.allSections, selectedClassLevelId],
  );

  const rows =
    activeTab === "levels"
      ? ctx.levels
      : activeTab === "streams"
        ? streams
        : sections;
  const { slice } = paginateSlice(rows, tablePage, ACADEMICS_PAGE_SIZE);

  const onError = (error: unknown) =>
    message.error(getApiErrorMessage(error, "Request failed."));

  const resetPage = () => setTablePage(1);

  const closeLevelModal = () => {
    setLevelModalOpen(false);
    setEditingLevel(null);
    levelForm.resetFields();
  };

  const closeStreamModal = () => {
    setStreamModalOpen(false);
    setEditingStream(null);
    streamForm.resetFields();
  };

  const closeSectionModal = () => {
    setSectionModalOpen(false);
    setEditingSection(null);
    sectionForm.resetFields();
  };

  const openLevelModal = useCallback((level?: ClassLevel) => {
    setEditingLevel(level ?? null);
    setLevelModalOpen(true);
  }, []);

  const openStreamModal = useCallback((stream?: AcademicStream) => {
    setEditingStream(stream ?? null);
    if (stream) {
      setSelectedClassLevelId(stream.classLevelId);
    }
    setStreamModalOpen(true);
  }, []);

  const openSectionModal = useCallback((section?: Section) => {
    setEditingSection(section ?? null);
    if (section) {
      setSelectedClassLevelId(section.classLevelId);
    }
    setSectionModalOpen(true);
  }, []);

  const confirmRemoveLevel = (level: ClassLevel) => {
    modal.confirm({
      title: `Delete "${level.name}"?`,
      content:
        "This cannot be undone. Class levels with sections, streams, enrollments, or gradebook records cannot be deleted.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: () => removeLevel(level),
    });
  };

  const confirmRemoveStream = (stream: AcademicStream) => {
    modal.confirm({
      title: `Delete "${stream.name}"?`,
      content:
        "This cannot be undone. Streams that still have sections assigned cannot be deleted.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: () => removeStream(stream),
    });
  };

  const confirmRemoveSection = (section: Section) => {
    modal.confirm({
      title: `Delete "${section.name}"?`,
      content:
        "This cannot be undone. Sections with enrollments, staffing, gradebook, or attendance records cannot be deleted.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: () => removeSection(section),
    });
  };

  const removeLevel = async (level: ClassLevel) => {
    try {
      await deleteLevel.mutateAsync(level.id);
      if (selectedClassLevelId === level.id) {
        setSelectedClassLevelId(undefined);
      }
      message.success("Class level deleted.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot delete this class level — it has sections, streams, or other linked records.",
          ),
        );
        return;
      }
      onError(error);
    }
  };

  const removeStream = async (stream: AcademicStream) => {
    try {
      await deleteStream.mutateAsync(stream.id);
      message.success("Stream deleted.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot delete this stream — sections are still assigned to it.",
          ),
        );
        return;
      }
      onError(error);
    }
  };

  const removeSection = async (section: Section) => {
    try {
      await deleteSection.mutateAsync(section.id);
      message.success("Section deleted.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot delete this section — it has enrollments, assignments, gradebook, or other linked records.",
          ),
        );
        return;
      }
      onError(error);
    }
  };

  const levelTableColumns = useMemo(() => {
    if (!ctx.canLevels) return baseLevelColumns;
    return [
      ...baseLevelColumns,
      {
        title: "",
        key: "actions",
        width: 88,
        render: (_: unknown, row: ClassLevel) => (
          <Space size={4}>
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${row.name}`}
              onClick={() => openLevelModal(row)}
            />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${row.name}`}
              onClick={() => confirmRemoveLevel(row)}
            />
          </Space>
        ),
      },
    ] satisfies ColumnsType<ClassLevel>;
  }, [ctx.canLevels, openLevelModal]);

  const streamTableColumns = useMemo(() => {
    if (!ctx.canLevels) return baseStreamColumns;
    return [
      ...baseStreamColumns,
      {
        title: "",
        key: "actions",
        width: 88,
        render: (_: unknown, row: AcademicStream) => (
          <Space size={4}>
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${row.name}`}
              onClick={() => openStreamModal(row)}
            />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${row.name}`}
              onClick={() => confirmRemoveStream(row)}
            />
          </Space>
        ),
      },
    ] satisfies ColumnsType<AcademicStream>;
  }, [ctx.canLevels, openStreamModal]);

  const sectionTableColumns = useMemo(() => {
    const base = buildBaseSectionColumns(sectionStreamsQuery.data ?? streams);
    if (!ctx.canSections) return base;
    return [
      ...base,
      {
        title: "",
        key: "actions",
        width: 88,
        render: (_: unknown, row: Section) => (
          <Space size={4}>
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${row.name}`}
              onClick={() => openSectionModal(row)}
            />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${row.name}`}
              onClick={() => confirmRemoveSection(row)}
            />
          </Space>
        ),
      },
    ] satisfies ColumnsType<Section>;
  }, [
    ctx.canSections,
    openSectionModal,
    sectionStreamsQuery.data,
    streams,
  ]);

  const levelSaving = createLevel.isPending || updateLevel.isPending;
  const streamSaving = createStream.isPending || updateStream.isPending;
  const sectionSaving = createSection.isPending || updateSection.isPending;

  return (
    <AcademicsPageShell>
      <AcademicsPageHeader />
      <AcademicsContextBar
        yearOptions={ctx.yearOptions}
        termOptions={ctx.termOptions}
        effectiveYearId={ctx.effectiveYearId}
        selectedTermId={ctx.selectedTermId}
        onYearChange={(value) => {
          ctx.setSelectedYearId(value);
          ctx.setSelectedTermId(undefined);
        }}
        onTermChange={ctx.setSelectedTermId}
        classLevels={ctx.levels.length}
        sections={ctx.allSections.length}
        subjects={ctx.subjects.length}
      />

      <AcademicsListCard
        title="Classes"
        action={
          activeTab === "levels" ? (
            <PrimaryButton
              disabled={!ctx.canLevels}
              onClick={() => openLevelModal()}
            >
              Add class
            </PrimaryButton>
          ) : activeTab === "streams" ? (
            <PrimaryButton
              disabled={!ctx.canLevels || !selectedClassLevelId}
              onClick={() => openStreamModal()}
            >
              Add stream
            </PrimaryButton>
          ) : (
            <PrimaryButton
              disabled={!ctx.canSections}
              onClick={() => openSectionModal()}
            >
              Add section
            </PrimaryButton>
          )
        }
        tabs={
          <AcademicsTabs
            activeKey={activeTab}
            onChange={(key) => {
              setActiveTab(key as "levels" | "streams" | "sections");
              resetPage();
            }}
            tabs={[
              { key: "levels", label: "Class levels" },
              { key: "streams", label: "Streams" },
              { key: "sections", label: "Sections" },
            ]}
          />
        }
        toolbar={
          activeTab === "streams" || activeTab === "sections" ? (
            <div className="academics-page__toolbar">
              <div className="academics-page__toolbar-filters">
                <Select
                  className="academics-page__select w-full"
                  allowClear={activeTab === "sections"}
                  placeholder={
                    activeTab === "streams"
                      ? "Select class level first"
                      : "Filter sections by class level"
                  }
                  options={ctx.levelOptions}
                  value={selectedClassLevelId}
                  onChange={(value) => {
                    setSelectedClassLevelId(value);
                    resetPage();
                  }}
                />
              </div>
            </div>
          ) : undefined
        }
        footer={
          <AcademicsPagination
            total={rows.length}
            page={tablePage}
            onPageChange={setTablePage}
          />
        }
      >
        <AcademicsTableWrap>
          {activeTab === "levels" ? (
            <DirectoryTable<ClassLevel>
              variant="academics"
              rowKey="id"
              columns={levelTableColumns}
              dataSource={slice as ClassLevel[]}
              locale={{ emptyText: "No records to display." }}
            />
          ) : activeTab === "streams" ? (
            <DirectoryTable<AcademicStream>
              variant="academics"
              rowKey="id"
              columns={streamTableColumns}
              dataSource={slice as AcademicStream[]}
              loading={streamsQuery.isFetching}
              locale={{ emptyText: "No records to display." }}
            />
          ) : (
            <DirectoryTable<Section>
              variant="academics"
              rowKey="id"
              columns={sectionTableColumns}
              dataSource={slice as Section[]}
              locale={{ emptyText: "No records to display." }}
            />
          )}
        </AcademicsTableWrap>
      </AcademicsListCard>

      <Modal
        title={editingLevel ? "Edit class level" : "Create class level"}
        open={levelModalOpen}
        footer={null}
        onCancel={closeLevelModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingLevel) {
            levelForm.setFieldsValue({ name: editingLevel.name });
          } else {
            levelForm.resetFields();
          }
        }}
        destroyOnHidden
      >
        <Form
          form={levelForm}
          layout="vertical"
          onFinish={async (values) => {
            try {
              if (editingLevel) {
                await updateLevel.mutateAsync({
                  id: editingLevel.id,
                  name: values.name as string,
                });
                message.success("Class level updated.");
              } else {
                await createLevel.mutateAsync(values);
                message.success("Class level created.");
              }
              closeLevelModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input placeholder="Grade 10" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={levelSaving} block>
            {editingLevel ? "Save changes" : "Add class"}
          </Button>
        </Form>
      </Modal>

      <Modal
        title={editingStream ? "Edit stream" : "Create stream"}
        open={streamModalOpen}
        footer={null}
        onCancel={closeStreamModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingStream) {
            streamForm.setFieldsValue({
              classLevelId: editingStream.classLevelId,
              name: editingStream.name,
              code: editingStream.code ?? undefined,
              description: editingStream.description ?? undefined,
            });
          } else {
            streamForm.resetFields();
            streamForm.setFieldsValue({ classLevelId: selectedClassLevelId });
          }
        }}
        destroyOnHidden
      >
        <Form
          form={streamForm}
          layout="vertical"
          initialValues={{ classLevelId: selectedClassLevelId }}
          onFinish={async (values) => {
            try {
              const payload = {
                classLevelId: values.classLevelId as string,
                name: values.name as string,
                code: values.code as string | undefined,
                description: values.description as string | undefined,
              };
              if (editingStream) {
                await updateStream.mutateAsync({
                  id: editingStream.id,
                  ...payload,
                });
                message.success("Stream updated.");
              } else {
                await createStream.mutateAsync(payload);
                message.success("Stream created.");
              }
              closeStreamModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item
            name="classLevelId"
            label="Class level"
            rules={[{ required: true }]}
          >
            <Select options={ctx.levelOptions} />
          </Form.Item>
          <Form.Item
            name="name"
            label="Stream name"
            rules={[{ required: true }]}
          >
            <Input placeholder="Natural Science" />
          </Form.Item>
          <Form.Item name="code" label="Code">
            <Input placeholder="NAT" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input placeholder="Science-focused stream" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={streamSaving} block>
            {editingStream ? "Save changes" : "Add stream"}
          </Button>
        </Form>
      </Modal>

      <Modal
        title={editingSection ? "Edit section" : "Create section"}
        open={sectionModalOpen}
        footer={null}
        onCancel={closeSectionModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingSection) {
            sectionForm.setFieldsValue({
              name: editingSection.name,
              classLevelId: editingSection.classLevelId,
              streamId: editingSection.streamId ?? undefined,
              roomNumber: editingSection.roomNumber ?? undefined,
            });
          } else {
            sectionForm.resetFields();
            sectionForm.setFieldsValue({ classLevelId: selectedClassLevelId });
          }
        }}
        destroyOnHidden
      >
        <Form
          form={sectionForm}
          key={editingSection?.id ?? `section-${selectedClassLevelId ?? "none"}`}
          layout="vertical"
          initialValues={{ classLevelId: selectedClassLevelId }}
          onFinish={async (values) => {
            try {
              const payload = {
                name: values.name as string,
                classLevelId: values.classLevelId as string,
                roomNumber: values.roomNumber as string | undefined,
                streamId: (values.streamId as string | undefined) ?? null,
              };
              if (editingSection) {
                await updateSection.mutateAsync({
                  id: editingSection.id,
                  ...payload,
                });
                message.success("Section updated.");
              } else {
                await createSection.mutateAsync({
                  name: payload.name,
                  classLevelId: payload.classLevelId,
                  roomNumber: payload.roomNumber,
                  ...(payload.streamId ? { streamId: payload.streamId } : {}),
                });
                message.success("Section created.");
              }
              closeSectionModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item name="name" label="Section" rules={[{ required: true }]}>
            <Input placeholder="Section A" />
          </Form.Item>
          <Form.Item
            name="classLevelId"
            label="Class level"
            rules={[{ required: true }]}
          >
            <Select
              options={ctx.levelOptions}
              onChange={(value) => {
                setSelectedClassLevelId(value);
                sectionForm.setFieldValue("streamId", undefined);
              }}
            />
          </Form.Item>
          <Form.Item name="streamId" label="Stream (optional)">
            <Select
              allowClear
              loading={sectionStreamsQuery.isFetching}
              options={sectionStreamOptions}
              placeholder="No stream"
            />
          </Form.Item>
          <Form.Item name="roomNumber" label="Room">
            <Input placeholder="Room 101" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={sectionSaving}
            block
          >
            {editingSection ? "Save changes" : "Add section"}
          </Button>
        </Form>
      </Modal>
    </AcademicsPageShell>
  );
}
