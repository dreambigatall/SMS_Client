import { Button } from "./button";
import { Notice } from "./feedback";

export type LoadErrorProps = {
  /** What went wrong, in words the person can use. */
  message: string;
  onRetry: () => unknown;
};

/** Stands in for a list or page that could not be loaded, with a way to try again. */
export function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <Notice tone="danger" className="ui-load-error">
      <span>{message}</span>
      <Button size="sm" onClick={() => void onRetry()}>
        Try again
      </Button>
    </Notice>
  );
}
