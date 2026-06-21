"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  useCreateGradingScale,
  useCreateResultFormula,
  useDeleteGradingScale,
  useDeleteResultFormula,
  useUpdateGradingScale,
  useUpdateResultFormula,
} from "@/store/serverstate/server/academics/mutation";
import {
  academicTermsQueryOptions,
  academicYearsQueryOptions,
  classLevelsQueryOptions,
  examPeriodsQueryOptions,
  gradingScalesQueryOptions,
  resultFormulasQueryOptions,
  subjectsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  GradingScale,
  ResultComponentType,
  ResultFormula,
} from "@/store/serverstate/server/academics/types";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SlidersOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Alert,
  Button,
  Card,
  Checkbox,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { startTransition, useMemo, useState } from "react";

type ScaleFormValues = {
  name: string;
  isDefault?: boolean;
  bands: {
    label: string;
    remark?: string;
    minScore: number;
    maxScore: number;
  }[];
};

type FormulaFormValues = {
  name: string;
  academicYearId: string;
  academicTermId?: string;
  classLevelId?: string;
  subjectId?: string;
  gradingScaleId: string;
  isDefault?: boolean;
  components: {
    componentType: ResultComponentType;
    examPeriodId?: string;
    weightPercent: number;
  }[];
};

const COMPONENT_OPTIONS = [
  { value: "GRADEBOOK_AVERAGE", label: "Gradebook average" },
  { value: "FORMAL_EXAM", label: "Formal exam" },
];

function numberText(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "-";
  const n = Number(value);
  return Number.isFinite(n) ? n.toString() : String(value);
}

function componentLabel(componentType: string) {
  return componentType === "GRADEBOOK_AVERAGE"
    ? "Gradebook average"
    : componentType === "FORMAL_EXAM"
      ? "Formal exam"
      : componentType;
}

export default function ResultRulesPage() {
  const { message } = App.useApp();
  const [scaleForm] = Form.useForm<ScaleFormValues>();
  const [formulaForm] = Form.useForm<FormulaFormValues>();
  const [isScaleModalOpen, setIsScaleModalOpen] = useState(false);
  const [isFormulaModalOpen, setIsFormulaModalOpen] = useState(false);
  const [editingScale, setEditingScale] = useState<GradingScale | null>(null);
  const [editingFormula, setEditingFormula] = useState<ResultFormula | null>(
    null,
  );
  const [formulaYearId, setFormulaYearId] = useState<string>();

  const sessionUser = getSessionUser();
  const canManageRules = Boolean(
    sessionUser?.permissions?.includes(PERMISSIONS.MANAGE_RESULT_RULES),
  );

  const scalesQuery = useQuery(gradingScalesQueryOptions());
  const formulasQuery = useQuery(resultFormulasQueryOptions());
  const yearsQuery = useQuery(academicYearsQueryOptions());
  const termsQuery = useQuery(academicTermsQueryOptions(formulaYearId));
  const classLevelsQuery = useQuery(classLevelsQueryOptions());
  const subjectsQuery = useQuery(subjectsQueryOptions());
  const examPeriodsQuery = useQuery(examPeriodsQueryOptions(formulaYearId));
  const createScale = useCreateGradingScale();
  const updateScale = useUpdateGradingScale();
  const deleteScale = useDeleteGradingScale();
  const createFormula = useCreateResultFormula();
  const updateFormula = useUpdateResultFormula();
  const deleteFormula = useDeleteResultFormula();

  const scales = useMemo(() => scalesQuery.data ?? [], [scalesQuery.data]);
  const formulas = useMemo(
    () => formulasQuery.data ?? [],
    [formulasQuery.data],
  );

  const openScaleModal = (scale?: GradingScale) => {
    setEditingScale(scale ?? null);
    if (scale) {
      scaleForm.setFieldsValue({
        name: scale.name,
        isDefault: scale.isDefault,
        bands: [...(scale.bands ?? [])]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((band) => ({
            label: band.label,
            remark: band.remark ?? undefined,
            minScore: Number(band.minScore),
            maxScore: Number(band.maxScore),
          })),
      });
    } else {
      scaleForm.setFieldsValue({
        isDefault: true,
        bands: [
          { label: "A", minScore: 90, maxScore: 100, remark: "Excellent" },
          { label: "B", minScore: 80, maxScore: 89.99, remark: "Very good" },
          { label: "C", minScore: 70, maxScore: 79.99, remark: "Good" },
          { label: "D", minScore: 60, maxScore: 69.99, remark: "Pass" },
          { label: "F", minScore: 0, maxScore: 59.99, remark: "Fail" },
        ],
      });
    }
    startTransition(() => setIsScaleModalOpen(true));
  };

  const openFormulaModal = (formula?: ResultFormula) => {
    setEditingFormula(formula ?? null);
    if (formula) {
      setFormulaYearId(formula.academicYearId);
      formulaForm.setFieldsValue({
        name: formula.name,
        academicYearId: formula.academicYearId,
        academicTermId: formula.academicTermId ?? undefined,
        classLevelId: formula.classLevelId ?? undefined,
        subjectId: formula.subjectId ?? undefined,
        gradingScaleId: formula.gradingScaleId,
        isDefault: formula.isDefault,
        components: [...(formula.components ?? [])]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((component) => ({
            componentType: component.componentType,
            examPeriodId: component.examPeriodId ?? undefined,
            weightPercent: Number(component.weightPercent),
          })),
      });
    } else {
      const currentYear = yearsQuery.data?.find((year) => year.isCurrent);
      const firstYear = currentYear ?? yearsQuery.data?.[0];
      const defaultScale = scales.find((scale) => scale.isDefault) ?? scales[0];
      formulaForm.setFieldsValue({
        academicYearId: firstYear?.id,
        gradingScaleId: defaultScale?.id,
        isDefault: true,
        components: [
          { componentType: "GRADEBOOK_AVERAGE", weightPercent: 40 },
          { componentType: "FORMAL_EXAM", weightPercent: 60 },
        ],
      });
      setFormulaYearId(firstYear?.id);
    }
    startTransition(() => setIsFormulaModalOpen(true));
  };

  const closeScaleModal = () => {
    scaleForm.resetFields();
    setEditingScale(null);
    startTransition(() => setIsScaleModalOpen(false));
  };

  const closeFormulaModal = () => {
    formulaForm.resetFields();
    setEditingFormula(null);
    startTransition(() => setIsFormulaModalOpen(false));
  };

  const saveScale = async () => {
    try {
      const values = await scaleForm.validateFields();
      const bands = values.bands.map((band, index) => ({
        label: band.label,
        remark: band.remark,
        minScore: band.minScore,
        maxScore: band.maxScore,
        sortOrder: index + 1,
      }));

      if (editingScale) {
        await updateScale.mutateAsync({
          id: editingScale.id,
          name: values.name,
          isDefault: values.isDefault,
          bands,
        });
        message.success("Grading scale updated.");
      } else {
        await createScale.mutateAsync({
          name: values.name,
          isDefault: values.isDefault,
          bands,
        });
        message.success("Grading scale created.");
      }
      closeScaleModal();
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) return;
      message.error(
        getApiErrorMessage(
          error,
          editingScale
            ? "Could not update grading scale."
            : "Could not create grading scale.",
        ),
      );
    }
  };

  const saveFormula = async () => {
    try {
      const values = await formulaForm.validateFields();
      const components = values.components.map((component, index) => ({
        componentType: component.componentType,
        examPeriodId:
          component.componentType === "FORMAL_EXAM"
            ? component.examPeriodId
            : undefined,
        weightPercent: component.weightPercent,
        sortOrder: index + 1,
      }));

      if (editingFormula) {
        await updateFormula.mutateAsync({
          id: editingFormula.id,
          name: values.name,
          academicYearId: values.academicYearId,
          academicTermId: values.academicTermId ?? null,
          classLevelId: values.classLevelId ?? null,
          subjectId: values.subjectId ?? null,
          gradingScaleId: values.gradingScaleId,
          isDefault: values.isDefault,
          components,
        });
        message.success("Result formula updated.");
      } else {
        await createFormula.mutateAsync({
          name: values.name,
          academicYearId: values.academicYearId,
          academicTermId: values.academicTermId ?? undefined,
          classLevelId: values.classLevelId ?? undefined,
          subjectId: values.subjectId ?? undefined,
          gradingScaleId: values.gradingScaleId,
          isDefault: values.isDefault,
          components,
        });
        message.success("Result formula created.");
      }
      closeFormulaModal();
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) return;
      message.error(
        getApiErrorMessage(
          error,
          editingFormula
            ? "Could not update result formula."
            : "Could not create result formula.",
        ),
      );
    }
  };

  const removeScale = async (scale: GradingScale) => {
    try {
      await deleteScale.mutateAsync(scale.id);
      message.success("Grading scale deleted.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          "Cannot delete this grading scale because result formulas still use it.",
        );
        return;
      }
      message.error(
        getApiErrorMessage(error, "Could not delete grading scale."),
      );
    }
  };

  const removeFormula = async (formula: ResultFormula) => {
    try {
      await deleteFormula.mutateAsync(formula.id);
      message.success("Result formula deleted.");
    } catch (error) {
      message.error(
        getApiErrorMessage(error, "Could not delete result formula."),
      );
    }
  };

  const scaleSaving = createScale.isPending || updateScale.isPending;
  const formulaSaving = createFormula.isPending || updateFormula.isPending;

  return (
    <div>
      <DashboardPageHeader
        icon={<SlidersOutlined />}
        title="Result rules"
        description="Configure grading scales and weighted result formulas. Report cards will use these configs instead of hardcoded rules."
        extra={
          canManageRules ? (
            <Space wrap>
              <Button
                size="large"
                icon={<PlusOutlined />}
                onClick={() => openScaleModal()}
              >
                New grading scale
              </Button>
              <Button
                type="primary"
                size="large"
                icon={<PlusOutlined />}
                disabled={!scales.length}
                onClick={() => openFormulaModal()}
              >
                New formula
              </Button>
            </Space>
          ) : null
        }
      />

      {scalesQuery.isError || formulasQuery.isError ? (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          message={getApiErrorMessage(
            scalesQuery.error ?? formulasQuery.error,
            "Could not load result rules.",
          )}
        />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(360px,0.8fr)_minmax(420px,1.2fr)]">
        <Card
          title="Grading scales"
          variant="outlined"
          className="border-teal-900/10 bg-white/90 shadow-sm shadow-teal-900/5"
        >
          <Table<GradingScale>
            rowKey="id"
            loading={scalesQuery.isFetching}
            dataSource={scales}
            pagination={{ pageSize: 5 }}
            expandable={{
              expandedRowRender: (scale) => (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={[...(scale.bands ?? [])].sort(
                    (a, b) => a.sortOrder - b.sortOrder,
                  )}
                  columns={[
                    { title: "Grade", dataIndex: "label" },
                    {
                      title: "Range",
                      render: (_, band) =>
                        `${numberText(band.minScore)} - ${numberText(
                          band.maxScore,
                        )}`,
                    },
                    { title: "Remark", dataIndex: "remark" },
                  ]}
                />
              ),
            }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No grading scales configured"
                />
              ),
            }}
            columns={[
              {
                title: "Name",
                dataIndex: "name",
                render: (value, row) => (
                  <Space>
                    <Typography.Text strong>{value}</Typography.Text>
                    {row.isDefault ? <Tag color="green">Default</Tag> : null}
                  </Space>
                ),
              },
              {
                title: "Bands",
                render: (_, row) => row.bands?.length ?? 0,
              },
              ...(canManageRules
                ? [
                    {
                      title: "Actions",
                      width: 120,
                      render: (_: unknown, row: GradingScale) => (
                        <Space>
                          <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => openScaleModal(row)}
                          />
                          <Popconfirm
                            title="Delete this grading scale?"
                            description="This cannot be undone. Scales used by formulas cannot be deleted."
                            okButtonProps={{
                              danger: true,
                              loading: deleteScale.isPending,
                            }}
                            onConfirm={() => removeScale(row)}
                          >
                            <Button
                              type="text"
                              danger
                              icon={<DeleteOutlined />}
                            />
                          </Popconfirm>
                        </Space>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </Card>

        <Card
          title="Result formulas"
          variant="outlined"
          className="border-teal-900/10 bg-white/90 shadow-sm shadow-teal-900/5"
        >
          <Table<ResultFormula>
            rowKey="id"
            loading={formulasQuery.isFetching}
            dataSource={formulas}
            pagination={{ pageSize: 6 }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No result formulas configured"
                />
              ),
            }}
            columns={[
              {
                title: "Formula",
                render: (_, row) => (
                  <div>
                    <Space wrap>
                      <Typography.Text strong>{row.name}</Typography.Text>
                      {row.isDefault ? <Tag color="green">Default</Tag> : null}
                    </Space>
                    <br />
                    <Typography.Text type="secondary" className="text-[13px]">
                      {[
                        row.academicYear?.name,
                        row.academicTerm?.name,
                        row.classLevel?.name ?? "All classes",
                        row.subject?.name ?? "All subjects",
                      ]
                        .filter(Boolean)
                        .join(" - ")}
                    </Typography.Text>
                  </div>
                ),
              },
              {
                title: "Scale",
                render: (_, row) =>
                  row.gradingScale?.name ?? row.gradingScaleId,
              },
              {
                title: "Weights",
                render: (_, row) => (
                  <Space wrap>
                    {(row.components ?? [])
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map((component) => (
                        <Tag key={component.id}>
                          {componentLabel(component.componentType)}{" "}
                          {numberText(component.weightPercent)}%
                        </Tag>
                      ))}
                  </Space>
                ),
              },
              ...(canManageRules
                ? [
                    {
                      title: "Actions",
                      width: 120,
                      render: (_: unknown, row: ResultFormula) => (
                        <Space>
                          <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => openFormulaModal(row)}
                          />
                          <Popconfirm
                            title="Delete this result formula?"
                            description="Report cards will no longer match this scope after deletion."
                            okButtonProps={{
                              danger: true,
                              loading: deleteFormula.isPending,
                            }}
                            onConfirm={() => removeFormula(row)}
                          >
                            <Button
                              type="text"
                              danger
                              icon={<DeleteOutlined />}
                            />
                          </Popconfirm>
                        </Space>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </Card>
      </div>

      <Modal
        title={editingScale ? "Edit grading scale" : "Create grading scale"}
        open={isScaleModalOpen}
        okText={editingScale ? "Save changes" : "Create scale"}
        confirmLoading={scaleSaving}
        onOk={saveScale}
        onCancel={closeScaleModal}
        width={760}
        destroyOnHidden
      >
        <Form form={scaleForm} layout="vertical" className="mt-4">
          <Form.Item
            name="name"
            label="Scale name"
            rules={[{ required: true, message: "Enter scale name" }]}
          >
            <Input placeholder="Default grading scale" />
          </Form.Item>
          <Form.Item name="isDefault" valuePropName="checked">
            <Checkbox>Make this the default grading scale</Checkbox>
          </Form.Item>
          <Form.List name="bands">
            {(fields, { add, remove }) => (
              <div className="space-y-3">
                {fields.map((field) => (
                  <div
                    key={field.key}
                    className="grid gap-3 rounded-xl border border-neutral-200 p-3 md:grid-cols-[90px_1fr_1fr_1fr_auto]"
                  >
                    <Form.Item
                      {...field}
                      name={[field.name, "label"]}
                      label="Grade"
                      rules={[{ required: true }]}
                    >
                      <Input placeholder="A" />
                    </Form.Item>
                    <Form.Item
                      {...field}
                      name={[field.name, "minScore"]}
                      label="Min"
                      rules={[{ required: true }]}
                    >
                      <InputNumber min={0} className="w-full" />
                    </Form.Item>
                    <Form.Item
                      {...field}
                      name={[field.name, "maxScore"]}
                      label="Max"
                      rules={[{ required: true }]}
                    >
                      <InputNumber min={0} className="w-full" />
                    </Form.Item>
                    <Form.Item
                      {...field}
                      name={[field.name, "remark"]}
                      label="Remark"
                    >
                      <Input placeholder="Excellent" />
                    </Form.Item>
                    <Button
                      danger
                      className="mt-8"
                      onClick={() => remove(field.name)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button onClick={() => add()}>Add grade band</Button>
              </div>
            )}
          </Form.List>
        </Form>
      </Modal>

      <Modal
        title={editingFormula ? "Edit result formula" : "Create result formula"}
        open={isFormulaModalOpen}
        okText={editingFormula ? "Save changes" : "Create formula"}
        confirmLoading={formulaSaving}
        onOk={saveFormula}
        onCancel={closeFormulaModal}
        width={820}
        destroyOnHidden
      >
        <Form form={formulaForm} layout="vertical" className="mt-4">
          <Form.Item
            name="name"
            label="Formula name"
            rules={[{ required: true, message: "Enter formula name" }]}
          >
            <Input placeholder="Term result formula" />
          </Form.Item>
          <div className="grid gap-3 md:grid-cols-2">
            <Form.Item
              name="academicYearId"
              label="Academic year"
              rules={[{ required: true, message: "Select academic year" }]}
            >
              <Select
                loading={yearsQuery.isFetching}
                options={(yearsQuery.data ?? []).map((year) => ({
                  value: year.id,
                  label: year.name,
                }))}
                onChange={(value) => {
                  startTransition(() => setFormulaYearId(value));
                  formulaForm.setFieldValue("academicTermId", undefined);
                }}
              />
            </Form.Item>
            <Form.Item name="academicTermId" label="Academic term">
              <Select
                allowClear
                placeholder="All terms"
                loading={termsQuery.isFetching}
                options={(termsQuery.data ?? []).map((term) => ({
                  value: term.id,
                  label: term.name,
                }))}
              />
            </Form.Item>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Form.Item name="classLevelId" label="Class level">
              <Select
                allowClear
                placeholder="All classes"
                loading={classLevelsQuery.isFetching}
                options={(classLevelsQuery.data ?? []).map((level) => ({
                  value: level.id,
                  label: level.name,
                }))}
              />
            </Form.Item>
            <Form.Item name="subjectId" label="Subject">
              <Select
                allowClear
                placeholder="All subjects"
                loading={subjectsQuery.isFetching}
                options={(subjectsQuery.data ?? []).map((subject) => ({
                  value: subject.id,
                  label: subject.name,
                }))}
              />
            </Form.Item>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Form.Item
              name="gradingScaleId"
              label="Grading scale"
              rules={[{ required: true, message: "Select grading scale" }]}
            >
              <Select
                options={scales.map((scale) => ({
                  value: scale.id,
                  label: scale.name,
                }))}
              />
            </Form.Item>
            <Form.Item name="isDefault" valuePropName="checked" label=" ">
              <Checkbox>Default for this scope</Checkbox>
            </Form.Item>
          </div>
          <Form.List name="components">
            {(fields, { add, remove }) => (
              <div className="space-y-3">
                {fields.map((field) => (
                  <div
                    key={field.key}
                    className="grid gap-3 rounded-xl border border-neutral-200 p-3 md:grid-cols-[1fr_1fr_130px_auto]"
                  >
                    <Form.Item
                      {...field}
                      name={[field.name, "componentType"]}
                      label="Component"
                      rules={[{ required: true }]}
                    >
                      <Select options={COMPONENT_OPTIONS} />
                    </Form.Item>
                    <Form.Item shouldUpdate noStyle>
                      {({ getFieldValue }) => {
                        const componentType = getFieldValue([
                          "components",
                          field.name,
                          "componentType",
                        ]);
                        return (
                          <Form.Item
                            {...field}
                            name={[field.name, "examPeriodId"]}
                            label="Exam period"
                            rules={
                              componentType === "FORMAL_EXAM"
                                ? [{ required: true, message: "Select exam" }]
                                : []
                            }
                          >
                            <Select
                              allowClear
                              disabled={componentType !== "FORMAL_EXAM"}
                              loading={examPeriodsQuery.isFetching}
                              options={(examPeriodsQuery.data ?? []).map(
                                (period) => ({
                                  value: period.id,
                                  label: period.name,
                                }),
                              )}
                            />
                          </Form.Item>
                        );
                      }}
                    </Form.Item>
                    <Form.Item
                      {...field}
                      name={[field.name, "weightPercent"]}
                      label="Weight %"
                      rules={[{ required: true }]}
                    >
                      <InputNumber min={0} max={100} className="w-full" />
                    </Form.Item>
                    <Button
                      danger
                      className="mt-8"
                      onClick={() => remove(field.name)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button
                  onClick={() =>
                    add({
                      componentType: "GRADEBOOK_AVERAGE",
                      weightPercent: 0,
                    })
                  }
                >
                  Add component
                </Button>
              </div>
            )}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
