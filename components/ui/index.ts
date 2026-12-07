// The SchoolHub design system. Screens import UI from here, never from antd or
// @ui-sdk/react directly, so which library draws a piece can change in one place.

export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "./button";
export {
  CheckboxField,
  PasswordField,
  SelectField,
  SwitchField,
  TextareaField,
  TextField,
  type SelectOption,
  type TextareaFieldProps,
  type TextFieldProps,
} from "./fields";
export {
  FormCheckbox,
  FormInput,
  FormNumberInput,
  FormSelect,
  FormSwitch,
  FormTextarea,
} from "./form-controls";
export { Badge, Notice, type Tone } from "./feedback";

// Page-level pieces: one header per page, metric cards, and Ant Design's Table themed.
export { PageHeader, type PageHeaderProps } from "./page-header";
export { MetricCard, MetricGrid, type MetricCardProps, type MetricTone } from "./metric-card";
export { DataTable, type DataTableProps } from "./data-table";

// Feedback from anywhere: toast.success("Saved"), await confirm({ title: "Delete?", danger: true }).
// AppOverlays in app/providers.tsx renders both.
export { toast } from "@ui-sdk/react/toast";
export { AppOverlays, confirm, type ConfirmQuestion } from "./overlays";

export { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
export {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
export {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
